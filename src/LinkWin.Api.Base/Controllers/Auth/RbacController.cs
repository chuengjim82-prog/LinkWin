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
        [FromServices] IWebHostEnvironment environment, [FromQuery] bool devTools = false)
    {
        var tree = await _menu.GetMenuTreeAsync(appsCode, HttpContext.RequestAborted);
        if (HttpContext.Items["grants"] is not List<LinkWin.Api.Base.Infrastructure.AppGrant> grants || !grants.Any(x=>x.IsAdmin))
            RemoveLogs(tree);
        else if (devTools && environment.IsDevelopment() && string.Equals(appsCode, "BASE", StringComparison.OrdinalIgnoreCase)
            && grants.Any(x => x.AppsCode == "BASE" && x.IsAdmin))
        {
            // 开发工具使用虚拟菜单，不写入业务菜单表。
            var group = tree.Find(node => node.MenuName == "开发管理");
            if (group == null)
            {
                group = new MenuTreeDto { Id = 9_000_000_000, MenuName = "开发管理", MenuIcon = "CodeOutlined" };
                tree.Add(group);
            }
            group.Children.Add(new MenuTreeDto
            {
                Id = 9_000_000_001, ParentId = group.Id, MenuName = "组件展示",
                MenuIcon = "AppstoreOutlined", MenuUrl = "/dev/components"
            });
        }
        return tree;
    }

    private static void RemoveLogs(List<MenuTreeDto> nodes)
    {
        nodes.RemoveAll(x=>x.MenuName=="系统日志" || x.MenuUrl.StartsWith("/logs/", StringComparison.OrdinalIgnoreCase));
        foreach (var node in nodes) RemoveLogs(node.Children);
    }
}
