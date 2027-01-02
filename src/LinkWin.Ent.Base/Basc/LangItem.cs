using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Basc;

[Table(Name = "tb_Basc_LangItem")]
public class LangItem : AuditEntity<int>
{
    public int AreaId { get; set; }
    public string TextCode { get; set; } = "";
    public string TextName { get; set; } = "";
    public string DefaultVal { get; set; } = "";
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
}
