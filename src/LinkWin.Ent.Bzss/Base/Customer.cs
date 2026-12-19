using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Base_Customer")]
public class Customer : AuditEntity<int>
{
    public string Code { get; set; } = "";

    public string NameEn { get; set; } = "";

    public string NameCn { get; set; } = "";

    public int CountryId { get; set; }

    public string? CityName { get; set; }

    public string? Contact { get; set; }

    public string? Phone { get; set; }

    public string? Email { get; set; }

    public string? Address { get; set; }

    public int? SaleManId { get; set; }

    public int? MercherId { get; set; }

    public string? Remark { get; set; }

    public bool IsActived { get; set; }
}
