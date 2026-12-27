using System.Text.Json.Nodes;
using LinkWin.Serv.Docs.Ai;

namespace LinkWin.Service.Tests;

public sealed class BillSchemaTests
{
    [Fact]
    public void PortEvidenceDoesNotSupplyBusinessIds()
    {
        var raw = Sample.Replace("\"WaybillNo\"", """
            "CustomsPortCode":"JEDDAH","CustomsPortName":"Jeddah","CustomsPortId":999,"DeliveryPlace":"Jeddah","WaybillNo"
            """);
        var bill = JsonNode.Parse(new BillSchema().Normalize(raw).Result)!["Bill"]!;
        Assert.Equal("JEDDAH", bill["CustomsPortCode"]!.ToString());
        Assert.Equal("Jeddah", bill["DeliveryPlace"]!.ToString());
        Assert.Null(bill["CustomsPortId"]);
    }

    private const string Sample = """
        {"DocumentType":"BL","Bill":{"WaybillNo":"TEST","GrossWeight":54475},"Containers":[
        {"ContainerNo":"tcnu 2432652","Packages":518,"GrossWeight":27220,"Volume":68},
        {"ContainerNo":"TCNU7214355","Packages":517,"GrossWeight":27250,"Volume":68}]}
        """;

    [Fact]
    public void ConflictingTotalIsWithheldAndBothNumbersAreAvailableForReview()
    {
        var (result, validation) = new BillSchema().Normalize(Sample);
        var bill = JsonNode.Parse(result)!["Bill"]!;
        var checks = JsonNode.Parse(validation)!;
        Assert.Null(bill["GrossWeight"]);
        Assert.Equal(1035, bill["Packages"]!.GetValue<int>());
        Assert.Equal(136, bill["Volume"]!.GetValue<int>());
        Assert.Equal(54470, checks["Conflicts"]!["GrossWeight"]!["Calculated"]!.GetValue<int>());
        Assert.Equal(54475, checks["Conflicts"]!["GrossWeight"]!["Reported"]!.GetValue<int>());
        Assert.DoesNotContain("InvalidNumber", validation);
    }

    [Fact]
    public void MissingVolumeIsNotInferredFromOtherRows()
    {
        var (result, validation) = new BillSchema().Normalize(Sample.Replace(":68",":null"));
        Assert.Contains("Unverified.Volume", validation);
        Assert.Null(JsonNode.Parse(result)!["Bill"]!["Volume"]);
    }

    [Fact]
    public void DuplicateAndInvalidNumbersAreDetected()
    {
        var schema = new BillSchema();
        Assert.Contains("Duplicate", schema.Normalize(Sample.Replace("7214355","2432652")).Validation);
        Assert.Contains("InvalidNumber", schema.Normalize(Sample.Replace("7214355","7214356")).Validation);
    }

    [Fact]
    public void RejectsWrongTypeAndNegativeNumbers()
    {
        var schema = new BillSchema();
        Assert.Throws<RecognitionException>(() => schema.Normalize(Sample.Replace("BL","Other")));
        Assert.Throws<RecognitionException>(() => schema.Normalize(Sample.Replace("518","-1")));
    }
}
