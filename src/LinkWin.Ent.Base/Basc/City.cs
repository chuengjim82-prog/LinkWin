using LinkWin.Core.Localization;
using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Basc;

[Table(Name = "tb_Basc_City")]
public class City : AuditEntity<int>, IDataNameRow
{
    public int CountryId { get; set; }
    public int NameLtId { get; set; }
    public string? NameLtCn { get; set; }

    public string? Remark { get; set; }
}
