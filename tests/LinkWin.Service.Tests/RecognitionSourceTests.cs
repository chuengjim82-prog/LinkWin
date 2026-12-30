using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Json;
using LinkWin.Api.Docs.Infrastructure;
using LinkWin.Core.Dtos;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;

namespace LinkWin.Service.Tests;

public sealed class RecognitionSourceTests
{
    private sealed class Orders(object file) : HttpMessageHandler, IHttpClientFactory
    {
        public HttpClient CreateClient(string name)
        {
            Assert.Equal("order", name);
            return new HttpClient(this, false) { BaseAddress = new Uri("http://localhost/") };
        }

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
        {
            Assert.Equal("/api/order/sea-order/15", request.RequestUri?.AbsolutePath);
            return Task.FromResult(new HttpResponseMessage
            {
                Content = JsonContent.Create(new { code = 0, data = new { files = new[] { file } } },
                    options: new JsonSerializerOptions())
            });
        }
    }

    [Theory]
    [InlineData(5, true, "BL", "BL")]
    [InlineData(5, false, "BL", "")]
    [InlineData(5, true, null, "")]
    [InlineData(0, true, "BL", "")]
    [InlineData(null, true, "BL", "")]
    public async Task OnlyConfiguredDefinitionsEnableRecognition(int? definition, bool extract, string? action, string expected)
    {
        var context = new DefaultHttpContext
        {
            User = new ClaimsPrincipal(new ClaimsIdentity(new[] { new Claim("app", "BZSS") }))
        };
        var config = new ConfigurationBuilder().AddInMemoryCollection(
            new Dictionary<string, string?> { ["Sources:Order:Apps:0"] = "BZSS" }).Build();
        using var orders = new Orders(new
        {
            Id = 9, IsUpload = true, FormFileId = 42, AttnType = "BL", ServAttnId = definition,
            NeExtract = extract, OcrAction = action
        });
        var source = new RecognitionSource(new HttpContextAccessor { HttpContext = context }, orders, config);
        var result = await source.OrderAsync("Order", 15, 9, 42, default);
        Assert.Equal(expected, result.Action);
        Assert.Equal("BL", result.Type);
        await Assert.ThrowsAsync<BusinessException>(() => source.VerifyAsync("Order", 15, 9, 41, default));
    }
}
