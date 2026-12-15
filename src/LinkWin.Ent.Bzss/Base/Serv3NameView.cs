using FreeSql.DataAnnotations;
using LinkWin.Core.Entities;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "vw_Base_Serv3Name", DisableSyncStructure = true)]
public class Serv3NameView : IAuditEntity
{
    [Column(IsPrimary = true, Name = "Id")]
    public long Id { get; set; }

    [Column(Name = "ServKindId")]
    public long ServKindId { get; set; }

    [Column(Name = "Code")]
    public string Code { get; set; } = "";

    [Column(Name = "NameEn")]
    public string NameEn { get; set; } = "";

    [Column(Name = "NameCn")]
    public string NameCn { get; set; } = "";

    [Column(Name = "SortIndex")]
    public int SortIndex { get; set; }

    [Column(Name = "IsSale")]
    public bool IsSale { get; set; }

    [Column(Name = "IsBuy")]
    public bool IsBuy { get; set; }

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

    [Column(Name = "ServKindCode")]
    public string ServKindCode { get; set; } = "";

    [Column(Name = "ServKindNameEn")]
    public string ServKindNameEn { get; set; } = "";

    [Column(Name = "ServKindNameCn")]
    public string ServKindNameCn { get; set; } = "";

    [Column(Name = "ServKindIndex")]
    public int ServKindIndex { get; set; }
}
