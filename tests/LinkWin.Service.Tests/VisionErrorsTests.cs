using LinkWin.Serv.Docs.Ai;

namespace LinkWin.Service.Tests;

public class VisionErrorsTests
{
    [Theory]
    [InlineData(400, "{\"error\":{\"code\":\"Arrearage\",\"message\":\"private\"}}", "ProviderArrearage", false)]
    [InlineData(403, "{\"error\":{\"code\":\"Arrearage\"}}", "ProviderArrearage", false)]
    [InlineData(400, "{\"error\":{\"code\":\"private\"}}", "ProviderHttp400", false)]
    [InlineData(429, "[]", "ProviderHttp429", true)]
    [InlineData(502, "<html>", "ProviderHttp502", true)]
    public void MapsOnlyKnownErrors(int status, string body, string expected, bool retry)
    {
        var error = VisionErrors.FromResponse(status, body);
        Assert.Equal(expected, error.Message);
        Assert.Equal(retry, error.Retry);
    }
}
