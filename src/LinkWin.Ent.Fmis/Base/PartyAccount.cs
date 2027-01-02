using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Fmis.Base;

[Table(Name = "tb_Base_PartyAccount")]
public sealed class PartyAccount
{
    [Column(IsPrimary = true, IsIdentity = true)]
    public int Id { get; set; }
    [Column(DbType = "int")]
    public int CompanyId { get; set; }
    [Column(DbType = "int")]
    public int PartyId { get; set; }
    [Column(DbType = "varchar(3)")]
    public string Currency { get; set; } = "";
    [Column(DbType = "nvarchar(250)")]
    public string Bank { get; set; } = "";
    [Column(DbType = "nvarchar(250)")]
    public string AccountName { get; set; } = "";
    [Column(DbType = "nvarchar(100)")]
    public string AccountNum { get; set; } = "";
    [Column(DbType = "bit")]
    public bool IsDefault { get; set; }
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
