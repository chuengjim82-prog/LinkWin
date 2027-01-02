using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace LinkWin.Dtos.Fmis.Common;

public sealed class FinanceDataRow
{
    public int Id { get; set; }
    public byte[] RowVer { get; set; } = [];
    public int CompanyId { get; set; }
    [MaxLength(3)]
    public string BaseCurrency { get; set; } = "";
    public DateTime? OpenDate { get; set; }
    public bool IsActived { get; set; }
    public byte PartyType { get; set; }
    public int SourceId { get; set; }
    [MaxLength(100)]
    public string Code { get; set; } = "";
    [MaxLength(250)]
    public string Name { get; set; } = "";
    public int PartyId { get; set; }
    [MaxLength(3)]
    public string Currency { get; set; } = "";
    public byte Terms { get; set; }
    public int CreditDays { get; set; }
    public bool NeedStatement { get; set; }
    public bool AllowPrepay { get; set; }
    [MaxLength(250)]
    public string Bank { get; set; } = "";
    [MaxLength(250)]
    public string AccountName { get; set; } = "";
    [MaxLength(100)]
    public string AccountNum { get; set; } = "";
    public bool IsDefault { get; set; }
    public int CustomerPartyId { get; set; }
    public int SupplierPartyId { get; set; }
    public int NameLtId { get; set; }
    public string DisplayName { get; set; } = "";
    public Dictionary<string, string?> Names { get; set; } = [];
    public byte Direction { get; set; }
    [MaxLength(3)]
    public string TargetCurrency { get; set; } = "";
    public DateTime? RateDate { get; set; }
    [JsonNumberHandling(JsonNumberHandling.AllowReadingFromString | JsonNumberHandling.WriteAsString)]
    public decimal Rate { get; set; }
}
