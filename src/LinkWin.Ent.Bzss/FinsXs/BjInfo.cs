using FreeSql.DataAnnotations;
using LinkWin.Core.Entities;

namespace LinkWin.Ent.Bzss.FinsXs;

[Table(Name = "tb_FinsXs_BjInfo")]
public class BjInfo : IAuditEntity
{
    [Column(IsPrimary = true, IsIdentity = true, Name = "Id")]
    public long Id { get; set; }

    [Column(Name = "Statusi")]
    public int Statusi { get; set; }

    [Column(Name = "Statuss")]
    public string Statuss { get; set; } = "";

    [Column(Name = "BjCode")]
    public string BjCode { get; set; } = "";

    [Column(Name = "BjName")]
    public string BjName { get; set; } = "";

    [Column(Name = "XsBjTplId")]
    public long XsBjTplId { get; set; }

    [Column(Name = "CustomerId")]
    public long CustomerId { get; set; }

    [Column(Name = "ServKindId")]
    public long ServKindId { get; set; }

    [Column(Name = "ServTypeId")]
    public long ServTypeId { get; set; }

    [Column(Name = "SettType")]
    public string SettType { get; set; } = "";

    [Column(Name = "Currency")]
    public string Currency { get; set; } = "";

    [Column(Name = "QuoDate")]
    public DateTime QuoDate { get; set; }

    [Column(Name = "BegDate")]
    public DateTime BegDate { get; set; }

    [Column(Name = "EndDate")]
    public DateTime EndDate { get; set; }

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

    [Column(Name = "DeleterId")]
    public long? DeleterId { get; set; }

    [Column(Name = "DeleterNic")]
    public string? DeleterNic { get; set; }

    [Column(Name = "DeleteTime")]
    public DateTime? DeleteTime { get; set; }

    [Column(IsIgnore = true)]
    public long? UpdaterId { get; set; }

    [Column(IsIgnore = true)]
    public string? UpdaterNic { get; set; }

    [Column(IsIgnore = true)]
    public DateTime? UpdateTime { get; set; }
}
