using Microsoft.Extensions.Options;

namespace LinkWin.Api.Gateway;

public class GatewayAuthenticationOptions
{
    public bool EnableTokenValidation { get; set; }

    public string[] AnonymousPrefixes { get; set; } = Array.Empty<string>();
}

public class GatewayJwtEnforcementMiddleware
{
    private readonly RequestDelegate _next;
    private readonly IOptionsMonitor<GatewayAuthenticationOptions> _options;

    public GatewayJwtEnforcementMiddleware(RequestDelegate next, IOptionsMonitor<GatewayAuthenticationOptions> options)
    {
        _next = next;
        _options = options;
    }

    public async Task Invoke(HttpContext context)
    {
        var opt = _options.CurrentValue;
        if (!opt.EnableTokenValidation)
        {
            await _next(context);
            return;
        }

        var path = context.Request.Path;
        if (path.Value?.Contains("/swagger", StringComparison.OrdinalIgnoreCase) == true)
        {
            await _next(context);
            return;
        }

        if ((opt.AnonymousPrefixes ?? Array.Empty<string>()).Any(prefix => path.StartsWithSegments(prefix)))
        {
            await _next(context);
            return;
        }

        if (context.User.Identity?.IsAuthenticated == true)
        {
            await _next(context);
            return;
        }

        context.Response.StatusCode = StatusCodes.Status401Unauthorized;
        context.Response.ContentType = "application/json";
        await context.Response.WriteAsync("{\"code\":401,\"message\":\"Unauthorized\"}");
    }
}
