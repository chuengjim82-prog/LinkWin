using LinkWin.Api.Shared.Logging;
using LinkWin.Api.Shared.Middlewares;
using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.Configuration;

namespace LinkWin.Api.Shared.Extensions;

public static class ApplicationBuilderExtensions
{
    public static IApplicationBuilder UseLinkWinMiddlewares(this IApplicationBuilder app) =>
        app.UseMiddleware<AccessLogMiddleware>()
           .UseMiddleware<GlobalExceptionMiddleware>()
           .UseCors();

    // File 在授权后启用 Swagger，其余宿主在认证前启用。
    public static void UseLinkWinSwagger(this WebApplication app)
    {
        if (!app.Configuration.GetValue<bool>("Swagger:Enabled")) return;
        app.UseSwagger();
        app.UseSwaggerUI();
    }
}
