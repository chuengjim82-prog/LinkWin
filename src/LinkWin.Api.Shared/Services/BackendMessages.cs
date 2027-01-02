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
            // 登录前只接受已启用的语言编码，已登录用户始终使用会话语言。
            if (http.User.Identity?.IsAuthenticated != true &&
                http.Request.Headers["X-LinkWin-Language"].ToString() is { Length: > 0 and <= 20 } code &&
                services.GetService<LanguageContext>() is { Current.Language: 0 } language)
            {
                var options = await resources.GetLanguagesAsync(http.RequestAborted);
                if (options.FirstOrDefault(x => x.LangCode.Equals(code, StringComparison.OrdinalIgnoreCase)) is { } option)
                    language.Current = option;
            }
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
