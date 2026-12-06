namespace LinkWin.Dtos.Bzss.Base;

public class CountryDto
{
    public long Id { get; set; }
    public string Code2 { get; set; } = "";
    public string Code3 { get; set; } = "";
    public string CnName { get; set; } = "";
    public string EnName { get; set; } = "";
    public string Currency { get; set; } = "";
    public int TimeZone { get; set; }
    public string? Remark { get; set; }
    public bool IsDeleted { get; set; }
    public long CreatorId { get; set; }
    public string CreatorNic { get; set; } = "";
    public DateTime CreateTime { get; set; }
    public long? UpdaterId { get; set; }
    public string? UpdaterNic { get; set; }
    public DateTime? UpdateTime { get; set; }
    public long? DeleterId { get; set; }
    public string? DeleterNic { get; set; }
    public DateTime? DeleteTime { get; set; }
}
