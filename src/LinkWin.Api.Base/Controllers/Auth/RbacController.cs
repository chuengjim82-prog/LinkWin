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
            RemoveAdminMenus(tree, grants?.Any(g => g.AppAdmin) == true);
        if (HttpContext.Items[typeof(LinkWin.Api.Base.Infrastructure.FunctionPermissions)] is LinkWin.Api.Base.Infrastructure.FunctionPermissions permissions)
            permissions.Filter(tree);
        return tree;
    }

    internal static void RemoveAdminMenus(List<MenuTreeDto> nodes, bool canManageApps)
    {
        nodes.RemoveAll(x => x.MenuCode is "dev" || x.MenuCode.StartsWith("dev.", StringComparison.OrdinalIgnoreCase)
            || x.MenuUrl.StartsWith("/dev/", StringComparison.OrdinalIgnoreCase)
            || (x.MenuCode == "auth.apps-users" && !canManageApps)
            || (!x.IsDirectory && x.CrudInfoId <= 0 && (
                x.MenuCode.StartsWith("auth.", StringComparison.OrdinalIgnoreCase) && x.MenuCode != "auth.apps-users"
                || x.MenuCode.StartsWith("organization.", StringComparison.OrdinalIgnoreCase)
                || x.MenuUrl.StartsWith("/logs/", StringComparison.OrdinalIgnoreCase))));
        foreach (var node in nodes) RemoveAdminMenus(node.Children, canManageApps);
        nodes.RemoveAll(x => (x.MenuCode is "auth" or "accounts") && x.Children.Count == 0);
    }
}
