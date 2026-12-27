using System.Text.Json;

namespace LinkWin.Serv.Docs.Ai;

public static class VisionErrors
{
    // SocketsHttpHandler 会把 ConnectCallback 的异常包装为 HttpRequestException。
    public static async Task<HttpResponseMessage> SendAsync(HttpClient client, HttpRequestMessage request, CancellationToken ct)
    {
        try { return await client.SendAsync(request, ct); }
        catch (HttpRequestException ex) when (ex.GetBaseException() is RecognitionException error)
        {
            throw new RecognitionException(error.Message, error.Retry);
        }
    }

    public static RecognitionException FromResponse(int status, string body)
    {
        try
        {
            using var doc = JsonDocument.Parse(body);
            var root = doc.RootElement;
            if (root.ValueKind == JsonValueKind.Object && root.TryGetProperty("error", out var error)
                && error.ValueKind == JsonValueKind.Object && error.TryGetProperty("code", out var code)
                && code.ValueKind == JsonValueKind.String && code.ValueEquals("Arrearage"))
                return new RecognitionException("ProviderArrearage");
        }
        catch (JsonException) { /* 网关也可能返回 HTML。 */ }
        return new RecognitionException($"ProviderHttp{status}", status is 408 or 429 or >= 500);
    }
}
