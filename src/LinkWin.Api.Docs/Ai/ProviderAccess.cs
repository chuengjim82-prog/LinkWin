using System.Net;
using System.Net.Http.Headers;
using System.Net.Sockets;
using System.Security.Cryptography;
using System.Text;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Docs.OcrAi;
using LinkWin.Serv.Docs.Ai;
using Microsoft.AspNetCore.DataProtection;

namespace LinkWin.Api.Docs.Ai;

public sealed class ProviderAccess(IDataProtectionProvider protection, IHttpClientFactory clients) : IProviderAccess
{
    private IDataProtector Vault(string code, string url) =>
        protection.CreateProtector("Docs.ProviderKey.v1", code, url);

    public byte[] Protect(string code, string url, string key) =>
        Vault(code, url).Protect(Encoding.UTF8.GetBytes(key));

    public HttpClient Client(AiProvider provider)
    {
        string key;
        try
        {
            key = Encoding.UTF8.GetString(Vault(provider.Code, provider.BaseUrl).Unprotect(provider.ApiKeyEncrypted));
        }
        catch (CryptographicException) { throw new RecognitionException("ProviderKeyUnavailable"); }
        var client = clients.CreateClient("vision");
        client.BaseAddress = new Uri(provider.BaseUrl);
        client.Timeout = TimeSpan.FromSeconds(provider.TimeoutSeconds);
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", key);
        return client;
    }

    public async Task<int> TestAsync(AiProvider provider, CancellationToken ct)
    {
        try
        {
            if (ProviderEndpoint.InteractiveOnly(new Uri(provider.BaseUrl)))
                throw new BusinessException("当前套餐仅限交互式工具，请改用百炼业务 API 地址和配套密钥");
            using var client = Client(provider);
            using var request = new HttpRequestMessage(HttpMethod.Get, "models");
            using var response = await VisionErrors.SendAsync(client, request, ct);
            if (!response.IsSuccessStatusCode)
                throw new BusinessException($"模型列表接口返回 HTTP {(int)response.StatusCode}，请检查地址、权限和接口支持情况");
            using var data = System.Text.Json.JsonDocument.Parse(await response.Content.ReadAsByteArrayAsync(ct));
            if (data.RootElement.ValueKind != System.Text.Json.JsonValueKind.Object ||
                !data.RootElement.TryGetProperty("data", out var models) || models.ValueKind != System.Text.Json.JsonValueKind.Array)
                throw new BusinessException("服务未返回兼容的模型列表");
            return models.GetArrayLength();
        }
        catch (RecognitionException ex) when (ex.Message == "ProviderAddressBlocked")
        {
            throw new BusinessException("服务域名解析到非公网地址，请检查 DNS 和代理设置");
        }
        catch (Exception ex) when (!ct.IsCancellationRequested && ex is HttpRequestException or OperationCanceledException
            or RecognitionException or System.Text.Json.JsonException)
        {
            throw new BusinessException("服务连接失败，请检查密钥、地址和超时设置");
        }
    }

    // 直接连接已检查的目标地址，避免 DNS 再次解析后转向内网。
    public static async ValueTask<Stream> Connect(SocketsHttpConnectionContext context, bool development, CancellationToken ct)
    {
        var ips = await Dns.GetHostAddressesAsync(context.DnsEndPoint.Host, ct);
        var targets = ips.Where(IsPublic).ToArray();
        if (targets.Length == 0)
            targets = ips.Where(ip => ProviderEndpoint.IsDevelopmentProxy(development, context.DnsEndPoint, ip)).ToArray();
        if (targets.Length == 0) throw new RecognitionException("ProviderAddressBlocked");
        var socket = new Socket(SocketType.Stream, ProtocolType.Tcp) { NoDelay = true };
        try
        {
            await socket.ConnectAsync(targets, context.DnsEndPoint.Port, ct);
            return new NetworkStream(socket, ownsSocket:true);
        }
        catch { socket.Dispose(); throw; }
    }

    private static bool IsPublic(IPAddress address)
    {
        var ip = address.IsIPv4MappedToIPv6 ? address.MapToIPv4() : address;
        var b = ip.GetAddressBytes();
        if (b.Length == 16) return (b[0] & 0xe0) == 0x20 && !(b[0]==0x20 && b[1] is 1 or 2);
        return b[0] is not (0 or 10 or 127 or >=224)
            && !(b[0]==169 && b[1]==254) && !(b[0]==172 && b[1] is >=16 and <=31)
            && !(b[0]==192 && b[1] is 0 or 168) && !(b[0]==100 && b[1] is >=64 and <=127)
            && !(b[0]==198 && b[1] is 18 or 19);
    }
}
