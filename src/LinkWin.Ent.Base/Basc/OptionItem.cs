using LinkWin.Core.Localization;
using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Basc;

[Table(Name = "tb_Basc_OptionItem")]
public class OptionItem : NullableTimeAuditEntity<int>, IDataNameRow
{
    public int KindId { get; set; }

    public string ItemCode { get; set; } = "";

    public int NameLtId { get; set; }
    public string? NameLtCn { get; set; }

    public int SortIndex { get; set; }

    public string? Remark { get; set; }
}
