namespace LinkWin.Dtos.Fmis.Bzss;

public class AccountFundFieldsDto
{
    public byte Statusi { get; set; }
    public int? CompanyId { get; set; }
    public DateOnly? OpenDate { get; set; }
    public string ShortName { get; set; } = "";
    public byte AccountType { get; set; }
    public string AccountName { get; set; } = "";
    public string AccountNum { get; set; } = "";
    public string AccountBank { get; set; } = "";
    public int CountryId { get; set; }
    public string Currency { get; set; } = "";
    public bool AllowMinus { get; set; }
    public int MakerId { get; set; }
    public bool NeedApprove { get; set; }
    public byte ApproveType { get; set; }
    public int ApproverId { get; set; }
    public int ReconcilerId { get; set; }
    public string? Remark { get; set; }
}
