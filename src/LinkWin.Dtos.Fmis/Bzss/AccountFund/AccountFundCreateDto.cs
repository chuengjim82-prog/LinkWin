using System.Text.Json.Serialization;

namespace LinkWin.Dtos.Fmis.Bzss;

public class AccountFundCreateDto : AccountFundFieldsDto
{
    [JsonNumberHandling(JsonNumberHandling.AllowReadingFromString | JsonNumberHandling.WriteAsString)]
    public decimal OpenAmount { get; set; }
}
