using System.Net;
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
            using var client = clients.CreateClient("sso");
            using var response = await client.SendAsync(request, context.RequestAborted);
            if (response.StatusCode != HttpStatusCode.OK)
            {
                context.Response.StatusCode = response.StatusCode == HttpStatusCode.Unauthorized ? 401 : 503;
                return;
            }
            using var result = JsonDocument.Parse(await response.Content.ReadAsStringAsync(context.RequestAborted));
            if (!result.RootElement.TryGetProperty("code", out var code) || code.GetInt32() != 0)
            {
                context.Response.StatusCode = 503;
                return;
            }
        }
        await next(context);
    }
}
