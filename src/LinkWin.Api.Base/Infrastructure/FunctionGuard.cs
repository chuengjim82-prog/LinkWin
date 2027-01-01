using LinkWin.Repo.Base.Auth;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Configuration;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Routing;

namespace LinkWin.Api.Base.Infrastructure;

public static class FunctionGuard
{
    public static bool CanManageOptions(HttpContext http)
    {
        if (http.User.FindFirst("app")?.Value == "BASE") return CanManage(http);
        if (!CanManage(http, "BZSS")) return false;
        var app = ((List<AppGrant>)http.Items["grants"]!).Single(g => g.AppsCode == "BZSS");
        if (app.Id <= 0) return false;
        http.RequestServices.GetRequiredService<LinkWin.Repo.Base.Basc.OptionScope>().AppsId = app.Id;
        return true;
    }

    public static bool CanManage(HttpContext http) => CanManage(http, "BASE");

    private static bool CanManage(HttpContext http, string code)
    {
        if (http.User.FindFirst("app")?.Value != code ||
            http.Items["grants"] is not List<AppGrant> grants ||
            !grants.Any(g => g.AppsCode == code)) return false;
        if (grants.Any(g => g.AppsCode == code && g.IsAdmin)) return true;
        return http.GetEndpoint() is RouteEndpoint endpoint &&
            endpoint.RoutePattern.RawText is string template &&
            http.Items[typeof(FunctionPermissions)] is FunctionPermissions permissions &&
            permissions.ExplicitlyAllows(http.Request.Method, template);
    }

    public static async Task Check(HttpContext ctx, RequestDelegate next)
    {
        if (ctx.User.Identity?.IsAuthenticated == true && ctx.GetEndpoint() is RouteEndpoint endpoint
            && endpoint.Metadata.GetMetadata<IAllowAnonymous>() == null
            && ctx.Items["grants"] is List<AppGrant> grants)
        {
            var app = SsoSessions.Require(grants, ctx.User.FindFirst("app")!.Value);
            if (!app.IsAdmin)
            {
                var local = endpoint.RoutePattern.RawText ?? ctx.Request.Path.Value!;
                var route = local;
                var method = ctx.Request.Method;
                // 业务和文件服务在原有会话校验请求中附带服务端匹配的路由模板。
                if (ctx.Request.Path.Value?.TrimEnd('/').Equals("/api/auth/me", StringComparison.OrdinalIgnoreCase) == true
                    && ctx.Request.Headers.TryGetValue("X-LinkWin-Route", out var forwarded))
                {
                    route = forwarded.ToString();
                    method = ctx.Request.Headers["X-LinkWin-Method"].ToString();
                }
                var access = await FunctionPermissions.Load(ctx.RequestServices.GetRequiredService<IPermissionRepository>(),
                    app.Id, int.Parse(ctx.User.FindFirst("sub")!.Value), ctx.RequestAborted);
                var allowed = LinkWin.Core.FunctionRoute.Normalize(route).StartsWith("/api/ocrai/", StringComparison.Ordinal)
                    ? access.ExplicitlyAllows(method, route)
                    : access.Allows(method, route);
                if (!allowed || (route != local && !access.Allows(ctx.Request.Method, local)))
                {
                    ctx.Response.StatusCode = StatusCodes.Status403Forbidden;
                    return;
                }
                ctx.Items[typeof(FunctionPermissions)] = access;
            }
            if (endpoint.Metadata.GetMetadata<Microsoft.AspNetCore.Mvc.Controllers.ControllerActionDescriptor>()
                ?.ControllerTypeInfo.AsType() == typeof(LinkWin.Api.Base.Controllers.Basc.CompanyController))
            {
                var scope = ctx.RequestServices.GetRequiredService<LinkWin.Repo.Base.Basc.CompanyScope>();
                scope.Ids = app.IsAdmin ? null : await ctx.RequestServices.GetRequiredService<IPermissionRepository>()
                    .ReadCompanyIdsAsync(app.Id,
                    int.Parse(ctx.User.FindFirst("sub")!.Value), ctx.RequestAborted);
                if (scope.Ids != null && (HttpMethods.IsPost(ctx.Request.Method) ||
                    ctx.Request.RouteValues.TryGetValue("id", out var raw) &&
                    (!int.TryParse(raw?.ToString(), out var id) || !scope.Ids.Contains(id))))
                {
                    ctx.Response.StatusCode = StatusCodes.Status403Forbidden;
                    return;
                }
            }
        }
        await next(ctx);
    }
}
