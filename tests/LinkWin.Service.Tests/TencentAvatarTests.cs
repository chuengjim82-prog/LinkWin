using System.Net;
using LinkWin.Core.Dtos;
using LinkWin.Serv.File;

namespace LinkWin.Service.Tests;

public class TencentAvatarTests
{
    private const string Key = "BASE/Auth/User/1/fixture.png";

    private sealed class Handler(Func<HttpRequestMessage, HttpResponseMessage> send) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
        {
            ct.ThrowIfCancellationRequested();
            return Task.FromResult(send(request));
        }
    }

    private static TencentObjectStore Store(HttpClient client) => new("test", new StorageProviderOptions
    {
        Bucket = "fixture-1234567890", Region = "ap-test", SecretId = "fake-test-id", SecretKey = "fake-test-key"
    }, client);

    [Theory]
    [InlineData(458574)]
    [InlineData(16 * 1024 * 1024)]
    public async Task OrderAttachmentUsesSignedReadWithoutSdkTempFile(int size)
    {
        const string key = "BZSS/Order/OdrHy/5/test.pdf";
        using var client = new HttpClient(new Handler(request =>
        {
            Assert.Equal("/" + key, request.RequestUri!.AbsolutePath);
            Assert.True(request.Headers.Contains("Authorization"));
            return new HttpResponseMessage(HttpStatusCode.OK) { Content = new ByteArrayContent(new byte[size]) };
        }));
        IObjectStore store = Store(client);
        await using var stream = await store.OpenContentAsync("test", key, size);
        Assert.Equal(size, stream.Length);
        Assert.IsType<MemoryStream>(stream);
    }

    [Theory]
    [InlineData(144834)]
    [InlineData(UserAvatar.MaxBytes)]
    public async Task SignedReadAcceptsCompleteImageWithoutCosRequestId(int length)
    {
        var bytes = new byte[length];
        bytes[0] = 137;
        bytes[^1] = 56;
        using var client = new HttpClient(new Handler(request =>
        {
            Assert.Equal(HttpMethod.Get, request.Method);
            Assert.Equal("https://fixture-1234567890.cos.ap-test.myqcloud.com/" + Key, request.RequestUri!.AbsoluteUri);
            Assert.True(request.Headers.Contains("Authorization"));
            Assert.Null(request.Headers.Range);
            return new HttpResponseMessage(HttpStatusCode.OK) { Content = new ByteArrayContent(bytes) };
        }));
        await using var stream = await Store(client).OpenSmallReadAsync("test", Key, length);
        Assert.False(stream.CanWrite);
        Assert.Equal(length, stream.Length);
        Assert.Equal(137, stream.ReadByte());
        stream.Position = length - 1;
        Assert.Equal(56, stream.ReadByte());
        Assert.Equal(-1, stream.ReadByte());
    }

    [Theory]
    [InlineData(200, 13, 502)]
    [InlineData(200, 11, 502)]
    [InlineData(206, 12, 502)]
    [InlineData(302, 12, 502)]
    [InlineData(403, 12, 502)]
    [InlineData(404, 12, 404)]
    public async Task RejectsPartialOrUnexpectedResponses(int status, int size, int code)
    {
        using var client = new HttpClient(new Handler(_ =>
        {
            var content = new ByteArrayContent(new byte[size]);
            content.Headers.ContentLength = null;
            return new HttpResponseMessage((HttpStatusCode)status) { Content = content };
        }));
        var error = await Assert.ThrowsAsync<BusinessException>(() => Store(client).OpenSmallReadAsync("test", Key, 12));
        Assert.Equal(code, error.Code);
    }
}
