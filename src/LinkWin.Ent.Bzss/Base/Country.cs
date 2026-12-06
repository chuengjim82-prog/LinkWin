using FreeSql.DataAnnotations;
using LinkWin.Ent.Base.Abstractions;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Base_Country")]
public class Country : IAuditEntity
{
    [Column(IsPrimary = true, IsIdentity = true, Name = "Id")]
    public long Id { get; set; }

    [Column(Name = "Code2")]
    public string Code2 { get; set; } = "";

    [Column(Name = "Code3")]
    public string Code3 { get; set; } = "";

    [Column(Name = "CnName")]
    public string CnName { get; set; } = "";

    [Column(Name = "EnName")]
    public string EnName { get; set; } = "";

    [Column(Name = "Currency")]
    public string Currency { get; set; } = "";

    [Column(Name = "TimeZone")]
    public int TimeZone { get; set; }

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
