using FreeSql.DataAnnotations;
using LinkWin.Ent.Base.Abstractions;

namespace LinkWin.Ent.Bzss.Basc;

[Table(Name = "tb_Basc_OptionItem")]
public class OptionItem : IAuditEntity
{
    [Column(IsPrimary = true, IsIdentity = true, Name = "Id")]
    public long Id { get; set; }

    [Column(Name = "TypeId")]
    public long TypeId { get; set; }

    [Column(Name = "ItemId")]
    public int ItemId { get; set; }

    [Column(Name = "ItemCode")]
    public string ItemCode { get; set; } = "";

    [Column(Name = "ItemName")]
    public string ItemName { get; set; } = "";

    [Column(Name = "SortIndex")]
    public int? SortIndex { get; set; }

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
