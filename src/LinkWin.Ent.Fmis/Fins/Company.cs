using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Fmis.Fins;

[Table(Name = "tb_Fins_Company")]
public sealed class Company
{
    [Column(IsPrimary = true, IsIdentity = true)]
    public int Id { get; set; }
    [Column(DbType = "int")]
    public int CompanyId { get; set; }
    [Column(DbType = "varchar(3)")]
    public string BaseCurrency { get; set; } = "";
    [Column(DbType = "date")]
    public DateTime OpenDate { get; set; }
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
