using FreeSql.DataAnnotations;
using LinkWin.Core.Entities;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Base_ConsigneeNo")]
public class ConsigneeNo : IAuditEntity
{
    [Column(IsPrimary = true, IsIdentity = true, Name = "Id")]
    public long Id { get; set; }

    [Column(Name = "ConsigneeId")]
    public long ConsigneeId { get; set; }

    [Column(Name = "CustPortId")]
    public long CustPortId { get; set; }

    [Column(Name = "AuthzNo")]
    public string AuthzNo { get; set; } = "";

    [Column(Name = "BegDate")]
    public DateTime BegDate { get; set; }

    [Column(Name = "EndDate")]
    public DateTime EndDate { get; set; }

    [Column(Name = "AuthzTypei")]
    public int AuthzTypei { get; set; }

    [Column(Name = "AuthzTypes")]
    public string AuthzTypes { get; set; } = "";

    [Column(Name = "AuthzExpi")]
    public int AuthzExpi { get; set; }

    [Column(Name = "AuthzExps")]
    public string AuthzExps { get; set; } = "";

    [Column(Name = "FormFileId")]
    public long? FormFileId { get; set; }

    [Column(Name = "FileNameO")]
    public string? FileNameO { get; set; }

    [Column(Name = "FileNameN")]
    public string? FileNameN { get; set; }

    [Column(Name = "Remark")]
    public string? Remark { get; set; }

    [Column(Name = "IsActived")]
    public bool IsActived { get; set; }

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
