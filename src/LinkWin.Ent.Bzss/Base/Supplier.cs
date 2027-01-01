using LinkWin.Core.Localization;
using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Base_Supplier")]
public class Supplier : AuditEntity<int>, IDataNameRow
{
    public string Code { get; set; } = "";

    public int NameLtId { get; set; }
    public string? NameLtCn { get; set; }

    public int CountryId { get; set; }

    public int? SortIndex { get; set; }

    public string? Contact { get; set; }

    public string? Phone { get; set; }

    public string? WebUrl { get; set; }

    public string? Address { get; set; }

    public string? Remark { get; set; }

    public bool IsActived { get; set; }
}
