using LinkWin.Core.Localization;
using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Basc;

[Table(Name = "tb_Basc_Currency")]
public class Currency : AuditEntity<int>, IDataNameRow
{
    public string Code { get; set; } = "";
    public string Symbol { get; set; } = "";

    public int NameLtId { get; set; }
    public string? NameLtCn { get; set; }

    public string? Remark { get; set; }
}
