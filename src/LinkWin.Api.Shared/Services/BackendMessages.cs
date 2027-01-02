using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace LinkWin.Api.Shared.Services;

internal static class BackendMessages
{
    public static async Task<string> ResolveAsync(HttpContext http, BackendMessage message)
    {
        var services = http.RequestServices;
        if (services == null || http.RequestAborted.IsCancellationRequested) return message.Format();
        try
        {
            var resources = services.GetService<ILanguageResourceService>();
            if (resources == null) return message.Format();
            var appId = http.Items["log.appId"] as int? ??
                (int.TryParse(http.User.FindFirst("app_id")?.Value, out var id) ? id : 0);
            var value = await resources.GetBackendTextAsync(appId, message.Area, message.Key, http.RequestAborted);
            return message.Format(value);
        }
        catch (Exception ex)
        {
            services.GetService<ILogger<LanguageContext>>()?.LogWarning(ex,
                "Backend message unavailable: {Area}.{Key}", message.Area, message.Key);
            return message.Format();
        }
    }
}
