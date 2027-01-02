using System.Text.Json.Serialization;

namespace LinkWin.Dtos.Fmis.Bzss;

public class AccountFundDto : AccountFundCreateDto
{
    public int Id { get; set; }
    [JsonNumberHandling(JsonNumberHandling.AllowReadingFromString | JsonNumberHandling.WriteAsString)]
    public decimal CalcAmount { get; set; }
    [JsonNumberHandling(JsonNumberHandling.AllowReadingFromString | JsonNumberHandling.WriteAsString)]
    public decimal TranAmount { get; set; }
    [JsonNumberHandling(JsonNumberHandling.AllowReadingFromString | JsonNumberHandling.WriteAsString)]
    public decimal FrozenAmount { get; set; }
    public DateTime? LastBankDate { get; set; }
    public DateTime? LastPostingTime { get; set; }
    public DateOnly? LastReconcileDate { get; set; }
    public byte[] RowVer { get; set; } = [];
}
