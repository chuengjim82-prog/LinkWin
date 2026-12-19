using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Serv.Base.Auth;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Api.Base.Controllers.Auth;

[ApiController]
[Route("api/auth")]
[Authorize]
public class RbacController : ControllerBase
{
    private readonly IMenuTreeService _menu;
    public RbacController(IMenuTreeService menu) => _menu = menu;

    [HttpGet("menus")]
    public async Task<List<MenuTreeDto>> Menus([FromQuery] string? appsCode,
        [FromServices] IWebHostEnvironment environment, [FromQuery] bool includeDeveloperMenus = false)
    {
        var tree = await _menu.GetMenuTreeAsync(appsCode, HttpContext.RequestAborted);
        var grants = HttpContext.Items["grants"] as List<LinkWin.Api.Base.Infrastructure.AppGrant>;
        if (grants?.Any(x => x.IsAdmin) != true)
            RemoveLogs(tree);
        var allowDevelopment = includeDeveloperMenus && environment.IsDevelopment()
            && string.Equals(appsCode, "BASE", StringComparison.OrdinalIgnoreCase)
            && grants?.Any(x => x.AppsCode == "BASE" && x.IsAdmin) == true;
        FilterDeveloperMenus(tree, allowDevelopment);
        return tree;
    }

    private static void FilterDeveloperMenus(List<MenuTreeDto> nodes, bool allowed)
    {
        foreach (var node in nodes)
        {
            if (node.MenuUrl.StartsWith("/dev/", StringComparison.OrdinalIgnoreCase))
                node.DeveloperMenu = allowed;
            FilterDeveloperMenus(node.Children, allowed);
        }
        nodes.RemoveAll(node => node.DeveloperMenu == false ||
            (node.MenuName == "开发管理" && (!allowed || node.Children.Count == 0)));
    }

    private static void RemoveLogs(List<MenuTreeDto> nodes)
    {
        nodes.RemoveAll(x=>x.MenuName=="系统日志" || x.MenuUrl.StartsWith("/logs/", StringComparison.OrdinalIgnoreCase));
        foreach (var node in nodes) RemoveLogs(node.Children);
    }
}
