using FreeSql.DataAnnotations;
using LinkWin.Ent.Base.Abstractions;

namespace LinkWin.Ent.Bzss.Basc;

[Table(Name = "tb_Basc_Parameter")]
public class Parameter : IAuditEntity
{
    [Column(IsPrimary = true, IsIdentity = true, Name = "Id")]
    public long Id { get; set; }

    [Column(Name = "ParamName")]
    public string? ParamName { get; set; }

    [Column(Name = "ParamValue")]
    public string? ParamValue { get; set; }

    [Column(Name = "ParamType")]
    public string? ParamType { get; set; }

    [Column(Name = "IsSysParam")]
    public bool? IsSysParam { get; set; }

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
