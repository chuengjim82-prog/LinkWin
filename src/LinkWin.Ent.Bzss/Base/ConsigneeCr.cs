using FreeSql.DataAnnotations;
using LinkWin.Core.Entities;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Base_ConsigneeCr")]
public class ConsigneeCr : IAuditEntity
{
    [Column(IsPrimary = true, IsIdentity = true, Name = "Id")]
    public long Id { get; set; }

    [Column(Name = "ConsigneeId")]
    public long? ConsigneeId { get; set; }

    [Column(Name = "AttnType")]
    public string? AttnType { get; set; }

    [Column(Name = "FormFileId")]
    public long? FormFileId { get; set; }

    [Column(Name = "FileNameO")]
    public string? FileNameO { get; set; }

    [Column(Name = "FileNameN")]
    public string? FileNameN { get; set; }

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
