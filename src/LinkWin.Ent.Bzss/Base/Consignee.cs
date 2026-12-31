using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Base_Consignee")]
public class Consignee : AuditEntity<int>
{
    public string Code { get; set; } = "";

    public string NameEn { get; set; } = "";

    public string NameLc { get; set; } = "";

    public int CountryId { get; set; }

    public string? CustRegNo { get; set; }

    public string? CustVatNo { get; set; }

    public string? Contact { get; set; }

    public string? Phone { get; set; }

    [Column(StringLength = 255)]
    public string? Address { get; set; }

    public string? Remark { get; set; }

    public bool IsActived { get; set; }
}
