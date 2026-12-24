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
    public async Task<List<MenuTreeDto>> Menus([FromQuery] string? appsCode)
    {
        var tree = await _menu.GetMenuTreeAsync(appsCode, HttpContext.RequestAborted);
        var grants = HttpContext.Items["grants"] as List<LinkWin.Api.Base.Infrastructure.AppGrant>;
        if (grants?.Any(x => x.IsAdmin) != true)
            RemoveAdminMenus(tree);
        return tree;
    }

    private static void RemoveAdminMenus(List<MenuTreeDto> nodes)
    {
        nodes.RemoveAll(x => x.MenuCode is "organization" or "organization.departments" or "organization.employees"
            || string.Equals(x.MenuCode, "logs", StringComparison.OrdinalIgnoreCase)
            || x.MenuUrl.StartsWith("/logs/", StringComparison.OrdinalIgnoreCase));
        foreach (var node in nodes) RemoveAdminMenus(node.Children);
    }
}
