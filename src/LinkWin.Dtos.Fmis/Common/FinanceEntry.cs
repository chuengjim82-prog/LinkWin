using System.Text.Json.Serialization;

namespace LinkWin.Dtos.Fmis.Common;

public sealed class FinanceEntry
{
    public int Id { get; set; }
    public int NameLtId { get; set; }
    public string Account { get; set; } = "";
    public string Target { get; set; } = "";
    public string Currency { get; set; } = "";
    public string BusinessDate { get; set; } = "";
    public string Evidence { get; set; } = "";
    public string Kind { get; set; } = "";
    [JsonNumberHandling(JsonNumberHandling.WriteAsString)]
    public decimal Amount { get; set; }
    [JsonNumberHandling(JsonNumberHandling.WriteAsString)]
    public decimal? Balance { get; set; }
}
