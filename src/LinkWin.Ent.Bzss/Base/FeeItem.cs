using FreeSql.DataAnnotations;
using LinkWin.Core.Entities;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Finis_FeeItem")]
public class FeeItem : IAuditEntity
{
    [Column(IsPrimary = true, IsIdentity = true, Name = "Id")]
    public long Id { get; set; }

    [Column(Name = "NameEn")]
    public string NameEn { get; set; } = "";

    [Column(Name = "NameCn")]
    public string NameCn { get; set; } = "";

    [Column(Name = "NameAR")]
    public string NameAr { get; set; } = "";

    [Column(Name = "SortIndex")]
    public int SortIndex { get; set; }

    [Column(Name = "FeeUnitId")]
    public int FeeUnitId { get; set; }

    [Column(Name = "SuppType")]
    public string? SuppType { get; set; }

    [Column(Name = "IsReimb")]
    public bool IsReimb { get; set; }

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
}
