using FreeSql.DataAnnotations;
using LinkWin.Core.Entities;

namespace LinkWin.Ent.Base.Base;

[Table(Name = "tb_Base_CsReceiver")]
public class CsReceiver : IAuditEntity
{
    [Column(IsPrimary = true, IsIdentity = true, Name = "Id")]
    public long Id { get; set; }

    [Column(Name = "CustomerId")]
    public long CustomerId { get; set; }

    [Column(Name = "CountryId")]
    public long CountryId { get; set; }

    [Column(Name = "Contact")]
    public string Contact { get; set; } = "";

    [Column(Name = "Phone")]
    public string Phone { get; set; } = "";

    [Column(Name = "Address")]
    public string Address { get; set; } = "";

    [Column(Name = "IsActived")]
    public bool IsActived { get; set; }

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
