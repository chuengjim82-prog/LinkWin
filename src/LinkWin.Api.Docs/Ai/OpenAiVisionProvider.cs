using System.Text.Json.Nodes;
using LinkWin.Serv.Docs.Ai;

namespace LinkWin.Api.Docs.Ai;

// 百炼和其他兼容 Chat Completions 的服务共用此协议适配器。
public sealed class OpenAiVisionProvider(ProviderAccess access) : IVisionProvider
{
    public string Protocol => "OpenAICompatible";

    public async Task<string> ExtractAsync(ModelRoute route, IReadOnlyList<string> pages, string prompt, VisionUsage usage, CancellationToken ct)
    {
        var model = route.Settings;
        var content = pages.Select(page => (object)new { type = "image_url", image_url = new { url = page } }).ToList();
        content.Add(new { type = "text", text = prompt });
        var body = ModelParameters.Parse(model.ExtraParams);
        body["model"] = model.ModelName;
        body["temperature"] = model.Temperature;
        body["max_tokens"] = model.MaxTokens;
        body["messages"] = new[] { new { role = "user", content } };
        if (model.DisableThinking) body["enable_thinking"] = false;
        using var client = access.Client(route.Connection);
        using var request = new HttpRequestMessage(HttpMethod.Post, "chat/completions");
        request.Content = JsonContent.Create(body);
        using var response = await VisionErrors.SendAsync(client, request, ct);
        if (!response.IsSuccessStatusCode)
        {
            var status = (int)response.StatusCode;
            // 仅解析已知错误码，供应商的原始错误可能包含请求内容。
            var bodyText = await response.Content.ReadAsStringAsync(ct);
            throw VisionErrors.FromResponse(status, bodyText);
        }
        var data = await response.Content.ReadFromJsonAsync<JsonObject>(ct);
        if (data?["usage"] is JsonObject tokens)
        {
            if (tokens["prompt_tokens"] is JsonValue p && p.TryGetValue<int>(out var input) && input >= 0)
                usage.InputTokens = input;
            if (tokens["completion_tokens"] is JsonValue c && c.TryGetValue<int>(out var output) && output >= 0)
                usage.OutputTokens = output;
        }
        var choice = data?["choices"]?[0];
        if (choice?["finish_reason"]?.ToString() != "stop" ||
            choice["message"]?["content"]?.GetValue<string>() is not { } result)
            throw new RecognitionException("IncompleteOutput");
        var value = result.Trim();
        if (value.StartsWith("```") && value.EndsWith("```") && value.Contains('\n'))
            value = value[(value.IndexOf('\n') + 1)..^3].Trim();
        return value;
    }
}
