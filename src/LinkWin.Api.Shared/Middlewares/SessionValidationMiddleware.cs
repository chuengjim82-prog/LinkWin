using Microsoft.AspNetCore.Routing;
using System.Net;
using LinkWin.Api.Shared.Services;
using LinkWin.Core.Localization;
using Microsoft.Extensions.DependencyInjection;
using System.Text.Json;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;

namespace LinkWin.Api.Shared.Middlewares;

// Verify session revocation against Base even when a service is called directly.
public sealed class SessionValidationMiddleware(RequestDelegate next, IConfiguration config)
{
    public async Task InvokeAsync(HttpContext context, IHttpClientFactory clients)
    {
        if (context.User.Identity?.IsAuthenticated == true)
        {
            var address = config["Sso:BaseUrl"] ?? "http://127.0.0.1:6602";
            using var request = new HttpRequestMessage(HttpMethod.Get, address.TrimEnd('/') + "/api/auth/me");
            request.Headers.TryAddWithoutValidation("Authorization", context.Request.Headers.Authorization.ToString());
            var route = (context.GetEndpoint() as RouteEndpoint)?.RoutePattern.RawText;
            request.Headers.Add("X-LinkWin-Route", route ?? context.Request.Path.Value ?? "/");
            request.Headers.Add("X-LinkWin-Method", context.Request.Method);
            using var client = clients.CreateClient("sso");
            using var response = await client.SendAsync(request, context.RequestAborted);
            if (response.StatusCode != HttpStatusCode.OK)
            {
                context.Response.StatusCode = response.StatusCode switch { HttpStatusCode.Unauthorized => 401, HttpStatusCode.Forbidden => 403, _ => 503 };
                return;
            }
            using var result = JsonDocument.Parse(await response.Content.ReadAsStringAsync(context.RequestAborted));
            if (!result.RootElement.TryGetProperty("code", out var code) || code.GetInt32() != 0)
            {
                context.Response.StatusCode = 503;
                return;
            }
            if (result.RootElement.TryGetProperty("data", out var data) && data.ValueKind == JsonValueKind.Object &&
                data.TryGetProperty("langCode", out var lang) && data.TryGetProperty("language", out var id) &&
                context.RequestServices.GetService<LanguageContext>() is { } language)
            {
                language.Current = new LanguageOption(id.GetInt32(), lang.GetString()!, data.GetProperty("langName").GetString()!,
                    data.GetProperty("isFromRtl").GetBoolean(), false);
                if (response.Headers.TryGetValues("X-Language-Version", out var versions))
                    context.RequestServices.GetRequiredService<LanguageCache>().Observe(versions.First());
            }
        }
        await next(context);
    }
}
