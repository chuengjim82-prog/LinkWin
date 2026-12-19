using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Base_Supplier")]
public class Supplier : AuditEntity<int>
{
    public string Code { get; set; } = "";

    public string NameEn { get; set; } = "";

    public string NameCn { get; set; } = "";

    public string NameLc { get; set; } = "";

    public int CountryId { get; set; }

    public string SuppType { get; set; } = "";

    public int? SortIndex { get; set; }

    public string? Contact { get; set; }

    public string? Phone { get; set; }

    public string? WebUrl { get; set; }

    public string? Address { get; set; }

    public string? Remark { get; set; }

    public bool IsActived { get; set; }
}
