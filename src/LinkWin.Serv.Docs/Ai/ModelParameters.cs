using System.Text.Json;
using LinkWin.Core.Dtos;

namespace LinkWin.Serv.Docs.Ai;

public static class ModelParameters
{
    public static Dictionary<string,object> Parse(string? json)
    {
        var result = new Dictionary<string,object>(StringComparer.OrdinalIgnoreCase);
        if (string.IsNullOrWhiteSpace(json)) return result;
        try
        {
            using var doc = JsonDocument.Parse(json);
            if (doc.RootElement.ValueKind != JsonValueKind.Object) throw new JsonException();
            foreach (var item in doc.RootElement.EnumerateObject())
            {
                if (item.Name.Trim().ToLowerInvariant() is "model" or "messages" or "temperature" or "max_tokens" or "enable_thinking"
                    or "stream" or "tools" or "api_key" or "authorization" or "base_url" or "apikey" or "api-key" or "access_token" or "password" or "secret"
                    || item.Name.Length is 0 or > 80 || !result.TryAdd(item.Name, item.Value.Clone()))
                    throw new JsonException();
            }
            return result;
        }
        catch (JsonException) { throw new BusinessException("扩展参数须为 JSON 对象，不能覆盖模型、消息、密钥或已有参数"); }
    }
}
