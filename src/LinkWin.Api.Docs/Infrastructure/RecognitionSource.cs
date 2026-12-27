using System.Text.Json;
using LinkWin.Core.Dtos;
using LinkWin.Serv.Docs.Doc;

namespace LinkWin.Api.Docs.Infrastructure;

public sealed class RecognitionSource(IHttpContextAccessor accessor, IHttpClientFactory clients,
    IConfiguration config) : IRecognitionSource
{
    private HttpContext Context => accessor.HttpContext ?? throw Denied();
    private string? Claim(string name) => Context.User.FindFirst(name)?.Value;
    public int AppId => int.TryParse(Claim("app_id"), out var id) && id > 0 ? id : throw Denied();
    public int UserId => int.TryParse(Claim("sub"), out var id) && id > 0 ? id : throw Denied();
    public string? NickName => Claim("nic");

    private static BusinessException Denied() => new("无权访问此来源或附件已更换", ApiCodes.Forbidden);

    public async Task<byte[]> ReadAsync(int fileId, CancellationToken ct)
    {
        using var client = clients.CreateClient("file");
        using var request = new HttpRequestMessage(HttpMethod.Get, $"api/file/file/{fileId}/content");
        request.Headers.TryAddWithoutValidation("Authorization", Context.Request.Headers.Authorization.ToString());
        using var response = await client.SendAsync(request, ct);
        if (!response.IsSuccessStatusCode || response.Content.Headers.ContentType?.MediaType == "application/json")
            throw new BusinessException("读取单据附件失败");
        return await response.Content.ReadAsByteArrayAsync(ct);
    }

    public async Task<string> VerifyAsync(string source, int businessId, int attachmentId, int fileId, CancellationToken ct) =>
        (await OrderAsync(source, businessId, attachmentId, fileId, ct)).Type;

    public async Task<(string Type, JsonElement Data, string Action)> OrderAsync(string source, int businessId, int attachmentId, int fileId, CancellationToken ct)
    {
        var app = Claim("app");
        if (source != "Order" || string.IsNullOrWhiteSpace(app) ||
            !config.GetSection("Sources:Order:Apps").GetChildren().Any(x =>
                string.Equals(x.Value, app, StringComparison.OrdinalIgnoreCase))) throw Denied();

        using var client = clients.CreateClient("order");
        using var request = new HttpRequestMessage(HttpMethod.Get, $"api/order/sea-order/{businessId}");
        request.Headers.TryAddWithoutValidation("Authorization", Context.Request.Headers.Authorization.ToString());
        using var response = await client.SendAsync(request, ct);
        if (!response.IsSuccessStatusCode) throw Denied();
        using var json = await response.Content.ReadFromJsonAsync<JsonDocument>(ct) ?? throw Denied();
        var root = json.RootElement;
        if (root.GetProperty("code").GetInt32() != 0) throw Denied();
        foreach (var file in root.GetProperty("data").GetProperty("files").EnumerateArray())
        {
            if (file.GetProperty("Id").GetInt64() == attachmentId &&
                file.GetProperty("IsUpload").ValueKind == JsonValueKind.True &&
                file.GetProperty("FormFileId").GetInt64() == fileId &&
                file.GetProperty("AttnType").GetString() is { Length: > 0 } type)
                return (type, root.GetProperty("data").Clone(), file.TryGetProperty("OcrAction", out var action) ? action.GetString() ?? "" : "");
        }
        throw Denied();
    }
}
