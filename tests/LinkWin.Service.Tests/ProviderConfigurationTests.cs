using System.Text.Json;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Docs.OcrAi;
using LinkWin.Serv.Docs.Ai;

namespace LinkWin.Service.Tests;

public class ProviderConfigurationTests
{
    [Theory]
    [InlineData("[]")]
    [InlineData("{\"MODEL\":\"overridden\"}")]
    [InlineData("{\"messages\":[]}")]
    [InlineData("{\"apiKey\":\"plaintext\"}")]
    [InlineData("{\"max_tokens\":1}")]
    [InlineData("{\"top_p\":0.1,\"top_p\":0.4}")]
    public void RejectsReservedFieldsAndDuplicates(string json) =>
        Assert.Throws<BusinessException>(() => ModelParameters.Parse(json));

    [Fact]
    public void PreservesParameterTypes()
    {
        var data = ModelParameters.Parse("""{"top_p":0.9,"response_format":{"type":"json_object"}}""");
        Assert.Equal(0.9m, ((JsonElement)data["top_p"]).GetDecimal());
        Assert.Equal("json_object", ((JsonElement)data["response_format"]).GetProperty("type").GetString());
    }

    [Fact]
    public void ProviderSerializationOmitsSecret()
    {
        var json = JsonSerializer.Serialize(new AiProvider { ApiKeyEncrypted = [1,2,3] });
        Assert.DoesNotContain("ApiKey", json);
    }
}
