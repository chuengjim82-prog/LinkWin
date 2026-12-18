using FreeSql.DataAnnotations;
using LinkWin.Core.Entities;

namespace LinkWin.Ent.Bzss.Basc;

[Table(Name = "tb_Basc_OptionItem")]
public class OptionItem : IAuditEntity
{
    [Column(IsPrimary = true, IsIdentity = true, Name = "Id")]
    public long Id { get; set; }

    [Column(Name = "KindId")]
    public long KindId { get; set; }

    [Column(Name = "ItemCode")]
    public string ItemCode { get; set; } = "";

    [Column(Name = "NameEN")]
    public string? NameEn { get; set; }

    [Column(Name = "NameCN")]
    public string NameCn { get; set; } = "";

    [Column(Name = "NameAR")]
    public string? NameAr { get; set; }

    [Column(Name = "SortIndex")]
    public int SortIndex { get; set; }

    [Column(Name = "Remark")]
    public string? Remark { get; set; }

    [Column(Name = "IsDeleted")]
    public bool IsDeleted { get; set; }

    [Column(Name = "CreatorId")]
    public long CreatorId { get; set; }

    [Column(Name = "CreatorNic")]
    public string CreatorNic { get; set; } = "";

    [Column(Name = "CreateTime")]
    public DateTime? CreateTime { get; set; }

    // 历史记录允许创建时间为空，新增时仍由审计接口写入时间。
    DateTime IAuditEntity.CreateTime
    {
        get => CreateTime.GetValueOrDefault();
        set => CreateTime = value;
    }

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
