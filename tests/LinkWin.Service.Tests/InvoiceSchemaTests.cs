using System.Text.Json;
using LinkWin.Core.Dtos;
using LinkWin.Serv.Docs.Ai;
using LinkWin.Serv.Docs.Doc;

namespace LinkWin.Service.Tests;

public sealed class InvoiceSchemaTests
{
    [Fact]
    public void InvoicePreservesLeadingZerosAndRejectsUnrelatedFields()
    {
        var output = new InvoiceSchema().Normalize("""
            {"DocumentType":"Invoice","Invoice":{"InvoiceNo":"0012","Currency":"usd","TtlAmount":123.4567,
            "InvoiceDate":"2024-02-29","ExporterName":" ACME Co., Ltd. ","BussType":"Legacy","IsPaymentVoucher":true,"Remark":"ignore","WaybillNo":"other"}}
            """);
        var invoice = JsonSerializer.Deserialize<JsonElement>(output.Result).GetProperty("Invoice");
        Assert.Equal("0012", invoice.GetProperty("InvoiceNo").GetString());
        Assert.Equal("USD", invoice.GetProperty("Currency").GetString());
        Assert.Equal("123.4567", invoice.GetProperty("TtlAmount").GetString());
        Assert.Equal("ACME Co., Ltd.", invoice.GetProperty("ExporterName").GetString());
        Assert.Equal(5, invoice.EnumerateObject().Count());
        Assert.Equal("{\"Warnings\":[]}", output.Validation);
    }

    [Theory]
    [InlineData("1,234")]
    [InlineData("1.23456")]
    [InlineData("1000000000000000")]
    [InlineData("-100")]
    public void AmbiguousOrInvalidValuesAreWithheld(string amount)
    {
        var output = new InvoiceSchema().Normalize(JsonSerializer.Serialize(new {
            DocumentType = "Invoice", Invoice = new { InvoiceNo = "1", Currency = "$", InvoiceDate = "2026-02-29", TtlAmount = amount }
        }));
        Assert.Single(JsonSerializer.Deserialize<JsonElement>(output.Result).GetProperty("Invoice").EnumerateObject());
        Assert.Contains("TtlAmount", output.Validation);
        Assert.Contains("InvoiceDate", output.Validation);
        Assert.Contains("Currency", output.Validation);
        Assert.Contains("ExporterName", output.Validation);
    }

    [Fact]
    public void InvalidExporterIsNotReplacedWithAnotherParty()
    {
        var output = new InvoiceSchema().Normalize(JsonSerializer.Serialize(new {
            DocumentType = "Invoice", Invoice = new { InvoiceNo = "1", ExporterName = new string('A', 201), ShipperName = "Other" }
        }));
        Assert.Contains("ExporterName", output.Validation);
        Assert.DoesNotContain("ExporterName", output.Result);
        Assert.DoesNotContain("Other", output.Result);
    }

    [Fact]
    public void RejectsBillAndMixedReceipts()
    {
        Assert.Throws<RecognitionException>(() => new InvoiceSchema().Normalize("""{"DocumentType":"BL","Bill":{}}"""));
        var data = JsonSerializer.Deserialize<JsonElement>("""
            {"header":{"RowVer":"v2"},"invoice":{"InvoiceNo":"kept","ExporterName":"ACME","Remark":"private"}}
            """);
        var json = BillReceipt.Capture(new([], [], "v1", ["InvoiceNo","ExporterName","Remark"]), data, "Invoice");
        Assert.Contains("\"ExporterName\":\"ACME\"", json);
        Assert.Contains("kept", json);
        Assert.DoesNotContain("private", json);
        Assert.Throws<BusinessException>(() => BillReceipt.Capture(new(["Vessel"], [], "v1", ["InvoiceNo"]), data, "Invoice"));
    }
}
