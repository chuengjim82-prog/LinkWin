using System.Text.Json;
using LinkWin.Dtos.Docs.OcrAi;
using LinkWin.Serv.Docs.OcrAi;
using LinkWin.Serv.Docs.Ai;

namespace LinkWin.Service.Tests;

public sealed class CarrierDiscoveryTests
{
    private static ProfileDto Template => new()
    {
        OcrAction = "BL", ActionCode = "BL", ProfileCode = "BL", IsActive = true,
        IsDefault = true, OcrPrompt = "template", OcrCheckRule = "{}", ModelCode = "test"
    };

    private static string Bill(string name) =>
        JsonSerializer.Serialize(new { Bill = new { WaybillNo = "ABC", CarrierName = name } });

    [Fact]
    public void CreatesReviewOnlyDraftWithoutUsingDocumentAsPrompt()
    {
        var draft = CarrierDiscovery.Draft(13, Bill("ASYAD LINE"), [Template]);
        Assert.NotNull(draft);
        Assert.Equal("BL_ASYAD_LINE",draft.ProfileCode);
        Assert.False(draft.IsDefault);
        Assert.False(draft.IsActive);
        Assert.Equal("template",draft.OcrPrompt);
        Assert.Equal("test",draft.ModelCode);
        Assert.Contains("#13",draft.Remark);
        ProfileRules.Validate(draft);
        Assert.Null(CarrierDiscovery.Draft(14,Bill("asyad   line co., LTD."),[Template,draft]));
        Assert.Equal("BL",ProfileRules.Choose([Template,draft],"BL",null,null,"ASYAD LINE").Profile.ProfileCode);
    }

    [Theory]
    [InlineData("MSC")]
    [InlineData("Mediterranean Shipping Company S.A.")]
    public void DetectsKnownAlias(string name)
    {
        var known = Template;
        known.IsDefault = false;
        known.ProfileCode = "BL_MSC";
        known.MatchRule = """{"CarrierCode":["MSC"],"Keywords":["MEDITERRANEAN SHIPPING COMPANY"]}""";
        Assert.Null(CarrierDiscovery.Draft(13,Bill(name),[Template,known]));
    }

    [Theory]
    [InlineData("N/A")]
    [InlineData("UNKNOWN")]
    [InlineData("")]
    [InlineData("xx@host.co")]
    [InlineData("MSC\nunknown")]
    public void RejectsUnreliableNames(string name) =>
        Assert.Null(CarrierDiscovery.Draft(13,Bill(name),[Template]));

    [Fact]
    public void IgnoresOtherDocumentsAndMissingNumbers()
    {
        Assert.Null(CarrierDiscovery.Draft(13,"""{"Invoice":{"ExporterName":"MSC"}}""",[Template]));
        Assert.Null(CarrierDiscovery.Draft(13,"""{"Bill":{"CarrierName":"MSC"}}""",[Template]));
    }
}
