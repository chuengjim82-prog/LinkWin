using FreeSql.DataAnnotations;
using LinkWin.Core.Entities;

namespace LinkWin.Ent.Base.Base;

[Table(Name = "tb_Base_Company")]
public class Company : IAuditEntity
{
    [Column(IsPrimary = true, IsIdentity = true, Name = "Id")]
    public long Id { get; set; }

    [Column(Name = "StatusI")]
    public int StatusI { get; set; }

    [Column(Name = "StatusS")]
    public string StatusS { get; set; } = "";

    [Column(Name = "EnName")]
    public string EnName { get; set; } = "";

    [Column(Name = "CnName")]
    public string CnName { get; set; } = "";

    [Column(Name = "CrNumber")]
    public string CrNumber { get; set; } = "";

    [Column(Name = "LegalMan")]
    public string LegalMan { get; set; } = "";

    [Column(Name = "RegDate")]
    public DateTime RegDate { get; set; }

    [Column(Name = "CountryId")]
    public long CountryId { get; set; }

    [Column(Name = "CityName")]
    public string CityName { get; set; } = "";

    [Column(Name = "Address")]
    public string Address { get; set; } = "";

    [Column(Name = "Phone")]
    public string Phone { get; set; } = "";

    [Column(Name = "Email")]
    public string Email { get; set; } = "";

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
