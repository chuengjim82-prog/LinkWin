using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Fmis.Base;

[Table(Name = "tb_Base_PartyInfo")]
public sealed class PartyInfo
{
    [Column(IsPrimary = true, IsIdentity = true)]
    public int Id { get; set; }
    [Column(DbType = "tinyint")]
    public byte PartyType { get; set; }
    [Column(DbType = "int")]
    public int SourceId { get; set; }
    [Column(DbType = "nvarchar(100)")]
    public string Code { get; set; } = "";
    [Column(DbType = "nvarchar(250)")]
    public string Name { get; set; } = "";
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
