using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Fmis.Base;

[Table(Name = "tb_Base_PartySetting")]
public sealed class PartySetting
{
    [Column(IsPrimary = true, IsIdentity = true)]
    public int Id { get; set; }
    [Column(DbType = "int")]
    public int CompanyId { get; set; }
    [Column(DbType = "int")]
    public int PartyId { get; set; }
    [Column(DbType = "varchar(3)")]
    public string Currency { get; set; } = "";
    [Column(DbType = "tinyint")]
    public byte Terms { get; set; }
    [Column(DbType = "int")]
    public int CreditDays { get; set; }
    [Column(DbType = "bit")]
    public bool NeedStatement { get; set; }
    [Column(DbType = "bit")]
    public bool AllowPrepay { get; set; }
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
