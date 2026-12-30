using System.Net.Http.Json;
using System.Text.Json;
using LinkWin.Core.Dtos;
using LinkWin.Serv.Docs.Doc;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;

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
        if (!response.IsSuccessStatusCode)
            throw FileError((int)response.StatusCode, "HTTP");
        if (response.Content.Headers.ContentType?.MediaType is "application/json" or "application/problem+json")
        {
            // File 的业务错误可能以 HTTP 200 返回，不向前端透传存储地址、签名或异常正文。
            try
            {
                using var json = await response.Content.ReadFromJsonAsync<JsonDocument>(ct);
                if (json?.RootElement is { ValueKind: JsonValueKind.Object } root &&
                    root.TryGetProperty("code", out var code) && code.ValueKind == JsonValueKind.Number &&
                    code.TryGetInt32(out var value))
                    throw FileError(value, "业务码");
            }
            catch (JsonException) { }
            throw new BusinessException("读取单据附件失败，文件服务未返回文件内容");
        }
        return await response.Content.ReadAsByteArrayAsync(ct);
    }

    private static BusinessException FileError(int code, string category)
    {
        var reason = code switch
        {
            ApiCodes.Unauthorized or ApiCodes.Forbidden or ApiCodes.SessionInvalidated => "请检查文件访问权限或登录状态",
            ApiCodes.NotFound => "文件不存在，请核对附件",
            ApiCodes.BadGateway => "请管理员检查文件服务的存储读取权限及下载日志",
            _ => "请联系管理员检查文件服务日志"
        };
        return new BusinessException($"读取单据附件失败（文件服务{category} {code}），{reason}");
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
            {
                // 校验来源与历史识别结果仍用订单快照。新任务只接受业务附件定义授权的识别方案。
                var enabled = file.TryGetProperty("ServAttnId", out var definition) &&
                    definition.ValueKind == JsonValueKind.Number && definition.TryGetInt32(out var defId) && defId > 0 &&
                    file.TryGetProperty("NeExtract", out var extract) && extract.ValueKind == JsonValueKind.True;
                var action = enabled && file.TryGetProperty("OcrAction", out var code) && code.ValueKind == JsonValueKind.String
                    ? code.GetString()?.Trim() : null;
                return (type, root.GetProperty("data").Clone(), action ?? "");
            }
        }
        throw Denied();
    }
}
