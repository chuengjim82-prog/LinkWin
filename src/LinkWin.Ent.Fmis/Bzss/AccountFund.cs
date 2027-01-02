using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Fmis.Bzss;

[Table(Name = "tb_Base_AccountFund")]
public class AccountFund : AuditEntity<int>
{
    public byte Statusi { get; set; }
    public int? CompanyId { get; set; }
    [Column(DbType = "date")]
    public DateTime? OpenDate { get; set; }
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
    [Column(Precision = 20, Scale = 2)]
    public decimal OpenAmount { get; set; }
    [Column(Precision = 20, Scale = 2)]
    public decimal CalcAmount { get; set; }
    [Column(Precision = 20, Scale = 2)]
    public decimal TranAmount { get; set; }
    [Column(Precision = 20, Scale = 2)]
    public decimal FrozenAmount { get; set; }
    public DateTime? LastBankDate { get; set; }
    [Column(DbType = "datetime2(3)")]
    public DateTime? LastPostingTime { get; set; }
    [Column(DbType = "date")]
    public DateTime? LastReconcileDate { get; set; }
    [Column(CanInsert = false, CanUpdate = false, DbType = "rowversion")]
    public byte[] RowVer { get; set; } = [];
}
