using FreeSql.DataAnnotations;
using LinkWin.Core.Entities;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "vw_Base_Services", DisableSyncStructure = true)]
public class ServicesView : IAuditEntity
{
    [Column(IsPrimary = true, Name = "Id")]
    public long Id { get; set; }

    [Column(Name = "ServItemId")]
    public long ServItemId { get; set; }

    [Column(Name = "ServNameId")]
    public long ServNameId { get; set; }

    [Column(Name = "SortIndex")]
    public int? SortIndex { get; set; }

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

    [Column(Name = "ServItemCode")]
    public string ServItemCode { get; set; } = "";

    [Column(Name = "ServItemNameEn")]
    public string ServItemNameEn { get; set; } = "";

    [Column(Name = "ServItemNameCn")]
    public string ServItemNameCn { get; set; } = "";

    [Column(Name = "ServItemIndex")]
    public int? ServItemIndex { get; set; }
    [Column(Name = "ServNameCode")]
    public string ServNameCode { get; set; } = "";

    [Column(Name = "ServNameNameEn")]
    public string ServNameNameEn { get; set; } = "";

    [Column(Name = "ServNameNameCn")]
    public string ServNameNameCn { get; set; } = "";

    [Column(Name = "ServNameIndex")]
    public int? ServNameIndex { get; set; }
}
