using System.Text.Json;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Docs.Doc;
using LinkWin.Serv.Docs.Doc;

namespace LinkWin.Service.Tests;

public sealed class BillReceiptTests
{
    private static readonly JsonElement Data = JsonSerializer.Deserialize<JsonElement>("""
        {"header":{"RowVer":"v2"},"bill":{"WaybillNo":"saved","Other":"private","Vessel":"ship"},
         "boxes":[{"ContainerNo":"TEST123","Packages":5,"Other":"private"}]}
        """);

    [Fact]
    public void CaptureUsesOnlySelectedPersistedFields()
    {
        var input = new ApplyRecognition(["WaybillNo","Other"], [new("test 123", ["Packages","Other"])], "v1");
        var receipt = JsonSerializer.Deserialize<JsonElement>(BillReceipt.Capture(input, Data));
        Assert.Equal("saved", receipt.GetProperty("Bill").GetProperty("WaybillNo").GetString());
        Assert.Single(receipt.GetProperty("Bill").EnumerateObject());
        Assert.Equal(5, receipt.GetProperty("Containers")[0].GetProperty("Packages").GetInt32());
        Assert.DoesNotContain("private", receipt.GetRawText());
    }

    [Fact]
    public void AddressAndVatAreNotStoredInBillReceipt()
    {
        var data = JsonSerializer.Deserialize<JsonElement>("""
            {"header":{"RowVer":"v2"},"bill":{"ConsigneeId":12,"ConsigneeAddress":"old","VatNo":"old"},"boxes":[]}
            """);
        var json = BillReceipt.Capture(new(["ConsigneeId","ConsigneeAddress","VatNo"], [], "v1"), data);
        var bill = JsonSerializer.Deserialize<JsonElement>(json).GetProperty("Bill");
        Assert.Single(bill.EnumerateObject());
        Assert.Equal(12, bill.GetProperty("ConsigneeId").GetInt32());
    }

    [Fact]
    public void RejectsUnchangedOrderEmptyReceiptAndDuplicateBoxes()
    {
        Assert.Throws<BusinessException>(() => BillReceipt.Capture(new(["Vessel"], [], "v2"), Data));
        Assert.Throws<BusinessException>(() => BillReceipt.Capture(new(["Other"], [], "v1"), Data));
        Assert.Throws<BusinessException>(() => BillReceipt.Capture(
            new([], [new("test123", ["Packages"]),new("TEST 123", ["Packages"])], "v1"), Data));
    }
}
