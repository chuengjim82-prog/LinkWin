using System.Net;

namespace LinkWin.Serv.Docs.Ai;

public static class ProviderEndpoint
{
    public static bool InteractiveOnly(Uri uri) =>
        uri.IdnHost.TrimEnd('.') is "token-plan.cn-beijing.maas.aliyuncs.com" or "coding.dashscope.aliyuncs.com";

    // 本机 TUN 代理使用的虚拟地址。仅允许开发环境下的百炼北京标准 HTTPS 接口。
    public static bool IsDevelopmentProxy(bool development, DnsEndPoint endpoint, IPAddress address)
    {
        if (!development || endpoint.Port != 443 ||
            !endpoint.Host.Equals("dashscope.aliyuncs.com", StringComparison.OrdinalIgnoreCase))
            return false;
        var bytes = (address.IsIPv4MappedToIPv6 ? address.MapToIPv4() : address).GetAddressBytes();
        return bytes.Length == 4
            ? bytes[0] == 198 && bytes[1] is 18 or 19
            : bytes is [0x20, 1, 0, 2, 0, 0, ..];
    }
}
