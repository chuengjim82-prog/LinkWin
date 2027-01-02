using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Fmis.Base;

[Table(Name = "tb_Base_ExchangeRate")]
public sealed class ExchangeRate
{
    [Column(IsPrimary = true, IsIdentity = true)]
    public int Id { get; set; }
    [Column(DbType = "int")]
    public int CompanyId { get; set; }
    [Column(DbType = "varchar(3)")]
    public string Currency { get; set; } = "";
    [Column(DbType = "varchar(3)")]
    public string TargetCurrency { get; set; } = "";
    [Column(DbType = "date")]
    public DateTime RateDate { get; set; }
    [Column(DbType = "decimal(20,10)")]
    public decimal Rate { get; set; }
    [Column(DbType = "bit")]
    public bool IsActived { get; set; }
    public int CreatorId { get; set; }
    public string CreatorNic { get; set; } = "";
    public DateTime CreateTime { get; set; }
    public int? UpdaterId { get; set; }
    public string? UpdaterNic { get; set; }
    public DateTime? UpdateTime { get; set; }
    [Column(CanInsert = false, CanUpdate = false, DbType = "rowversion")]
    public byte[] RowVer { get; set; } = [];
}
