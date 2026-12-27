using LinkWin.Core.Dtos;
using LinkWin.Dtos.Docs.OcrAi;
using LinkWin.Serv.Docs.Ai;

namespace LinkWin.Service.Tests;

public sealed class ProfileRulesTests
{
    private static ProfileDto[] Profiles() =>
    [
        new() { OcrAction="BL", ActionCode="BL", ProfileCode="BL", IsActive=true, IsDefault=true },
        new() { OcrAction="BL", ActionCode="BL", ProfileCode="MSC", IsActive=true, Priority=100,
            MatchRule="""{"CarrierCode":["MSC"],"Keywords":["MSC LINE"]}""" },
        new() { OcrAction="BL", ActionCode="BL", ProfileCode="COSCO", IsActive=true, Priority=100,
            MatchRule="""{"CarrierCode":["COSCO"],"Keywords":["COSCO SHIPPING"]}""" }
    ];

    [Theory]
    [InlineData(null,"msc","COSCO SHIPPING","MSC","Carrier")]
    [InlineData("COSCO","MSC","","COSCO","Manual")]
    [InlineData(null,null,"COSCO\n shipping","COSCO","Keyword")]
    [InlineData(null,null,"MSC LINE COSCO SHIPPING","BL","Default")]
    [InlineData(null,null,"","BL","Default")]
    public void ChoosesExpectedProfile(string? manual,string? carrier,string text,string code,string mode)
    {
        var result=ProfileRules.Choose(Profiles(),"BL",manual,carrier,text);
        Assert.Equal(code,result.Profile.ProfileCode);
        Assert.Equal(mode,result.Mode);
    }

    [Fact]
    public void PriorityDisabledAndInvalidRules()
    {
        var rows=Profiles();
        rows[1].Priority=110;
        Assert.Equal("MSC",ProfileRules.Choose(rows,"BL",null,null,"MSC LINE COSCO SHIPPING").Profile.ProfileCode);
        rows[1].IsActive=false;
        Assert.Throws<BusinessException>(()=>ProfileRules.Choose(rows,"BL","MSC",null,""));
        Assert.Throws<BusinessException>(()=>ProfileRules.Choose(rows,"Invoice","COSCO",null,""));
        rows[2].MatchRule="""{"Script":"bad"}""";
        Assert.Throws<BusinessException>(()=>ProfileRules.Validate(rows[2]));
    }

    [Fact]
    public void AppliesOnlyConfiguredValidation()
    {
        var p=Profiles()[0];
        p.OcrCheckRule="""{"Required":["WaybillNo"],"DecimalPlaces":{"Volume":2},"MaxLength":{"Vessel":3}}""";
        ProfileRules.Validate(p);
        var json=ProfileRules.Check(p,"""{"Bill":{"Volume":1.234,"Vessel":"ship"}}""","{}");
        foreach(var key in new[]{"WaybillNo","Volume","Vessel"}) Assert.Contains("Unverified."+key,json);
    }
}
