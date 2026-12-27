using System.Net;
using LinkWin.Serv.Docs.Ai;

namespace LinkWin.Service.Tests;

public class ProviderEndpointTests
{
    [Theory]
    [InlineData("198.18.2.58", true)]
    [InlineData("2001:2::230", true)]
    [InlineData("2001:2:1::1", false)]
    [InlineData("127.0.0.1", false)]
    [InlineData("192.168.0.1", false)]
    [InlineData("::1", false)]
    [InlineData("169.254.169.254", false)]
    public void ProxyRequiresTrustedDevelopmentEndpoint(string ip, bool allowed)
    {
        var address = IPAddress.Parse(ip);
        var host = new DnsEndPoint("dashscope.aliyuncs.com", 443);
        Assert.Equal(allowed, ProviderEndpoint.IsDevelopmentProxy(true, host, address));
        Assert.False(ProviderEndpoint.IsDevelopmentProxy(false, host, address));
        Assert.False(ProviderEndpoint.IsDevelopmentProxy(true, new(host.Host, 444), address));
        Assert.False(ProviderEndpoint.IsDevelopmentProxy(true, new(host.Host + ".example", 443), address));
    }

    [Fact]
    public async Task BlockedAddressIsNotRetried()
    {
        using var client = new HttpClient(new SocketsHttpHandler
        {
            UseProxy = false,
            ConnectCallback = (_, _) => throw new RecognitionException("ProviderAddressBlocked")
        });
        using var request = new HttpRequestMessage(HttpMethod.Get, "https://example.invalid/models");
        var error = await Assert.ThrowsAsync<RecognitionException>(() => VisionErrors.SendAsync(client, request, default));
        Assert.Equal("ProviderAddressBlocked", error.Message);
        Assert.False(error.Retry);
    }

    [Fact]
    public void DistinguishesInteractivePlan()
    {
        Assert.True(ProviderEndpoint.InteractiveOnly(new Uri("https://token-plan.cn-beijing.maas.aliyuncs.com/compatible-mode/v1/")));
        Assert.False(ProviderEndpoint.InteractiveOnly(new Uri("https://dashscope.aliyuncs.com/compatible-mode/v1/")));
    }
}
