using FreeSql.DataAnnotations;
using LinkWin.Core.Entities;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "vw_Base_Serv4ItemCost", DisableSyncStructure = true)]
public class Serv4ItemCostView : IAuditEntity
{
    [Column(IsPrimary = true, Name = "Id")]
    public long Id { get; set; }

    [Column(Name = "ServItemId")]
    public long ServItemId { get; set; }

    [Column(Name = "FeeItemId")]
    public long FeeItemId { get; set; }

    [Column(Name = "SortIndex")]
    public int SortIndex { get; set; }

    [Column(Name = "PayType")]
    public int PayType { get; set; }

    [Column(Name = "IsNecessary")]
    public bool IsNecessary { get; set; }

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
    public string ServItemCode { get; set; } = "";
    public string ServItemNameEn { get; set; } = "";
    public string ServItemNameCn { get; set; } = "";
    public int? ServItemIndex { get; set; }
    public string FeeItemNameEn { get; set; } = "";
    public string FeeItemNameCn { get; set; } = "";
    public string FeeItemUnit { get; set; } = "";
    public string? SuppType { get; set; }
    public bool? IsReimb { get; set; }
    public bool IsSale { get; set; }
    public bool IsBuy { get; set; }
}
