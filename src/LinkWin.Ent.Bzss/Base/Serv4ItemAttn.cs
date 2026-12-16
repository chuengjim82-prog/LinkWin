using FreeSql.DataAnnotations;
using LinkWin.Core.Entities;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Base_Serv4ItemAttn")]
public class Serv4ItemAttn : IAuditEntity
{
    [Column(IsPrimary = true, IsIdentity = true, Name = "Id")]
    public long Id { get; set; }

    [Column(Name = "ServItemId")]
    public long ServItemId { get; set; }

    [Column(Name = "FileNameEn")]
    public string FileNameEn { get; set; } = "";

    [Column(Name = "FileNameCn")]
    public string FileNameCn { get; set; } = "";

    [Column(Name = "AttnType")]
    public string AttnType { get; set; } = "";

    [Column(Name = "FileType")]
    public string FileType { get; set; } = "";

    [Column(Name = "SortIndex")]
    public int SortIndex { get; set; }

    [Column(Name = "DirtType")]
    public int DirtType { get; set; }

    [Column(Name = "NeAudit")]
    public bool NeAudit { get; set; }

    [Column(Name = "NeExtract")]
    public bool NeExtract { get; set; }

    [Column(Name = "Remark")]
    public string? Remark { get; set; }

    [Column(Name = "IsDeleted")]
    public bool IsDeleted { get; set; }

    [Column(Name = "CreatorId")]
    public long CreatorId { get; set; }

    [Column(Name = "CreatorNic")]
    public string CreatorNic { get; set; } = "";

    [Column(Name = "CreateTime")]
    public DateTime CreateTime { get; set; }

    [Column(Name = "UpdaterId")]
    public long? UpdaterId { get; set; }

    [Column(Name = "UpdaterNic")]
    public string? UpdaterNic { get; set; }

    [Column(Name = "UpdateTime")]
    public DateTime? UpdateTime { get; set; }

    [Column(Name = "DeleterId")]
    public long? DeleterId { get; set; }

    [Column(Name = "DeleterNic")]
    public string? DeleterNic { get; set; }

    [Column(Name = "DeleteTime")]
    public DateTime? DeleteTime { get; set; }
}
