using Microsoft.AspNetCore.Authentication.JwtBearer;

namespace LinkWin.Api.Base.Infrastructure;

public static class SsoGuard
{
    public static async Task Validate(TokenValidatedContext ctx)
    {
        var principal = ctx.Principal!;
        if (!long.TryParse(principal.FindFirst("sub")?.Value, out var uid) ||
            !Guid.TryParse(principal.FindFirst("sid")?.Value, out var sid))
        {
            ctx.Fail("Missing session");
            return;
        }
        var grants = await ctx.HttpContext.RequestServices.GetRequiredService<SsoSessions>().Grants(uid, sid);
        if (!grants.Any(x => x.AppsCode == principal.FindFirst("app")?.Value))
            ctx.Fail("Session expired or application access revoked");
        else ctx.HttpContext.Items["grants"] = grants;
    }

    public static async Task Authorize(HttpContext ctx, RequestDelegate next)
    {
        if (ctx.User.Identity?.IsAuthenticated == true && ctx.Request.Path.StartsWithSegments("/api/auth", out var rest))
        {
            var code = ctx.User.FindFirst("app")?.Value;
            var action = rest.Value?.TrimEnd('/').ToLowerInvariant();
            var write = !HttpMethods.IsGet(ctx.Request.Method) && !HttpMethods.IsHead(ctx.Request.Method);
            var managesAccess = rest.StartsWithSegments("/apps-users") || rest.StartsWithSegments("/users")
                || rest.StartsWithSegments("/apps-infos");
            var grants = (List<AppGrant>)ctx.Items["grants"]!;
            if ((write && managesAccess && !grants.Any(x => x.IsAdmin))
                || (action == "/menus" && !string.Equals(ctx.Request.Query["appsCode"], code, StringComparison.OrdinalIgnoreCase))
                || (code != "BASE" && action is not ("/menus" or "/apps" or "/me" or "/change-password" or "/logout" or "/refresh" or "/login")))
            {
                ctx.Response.StatusCode = 403;
                return;
            }
        }
        await next(ctx);
    }
}
