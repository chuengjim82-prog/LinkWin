using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Basc;

[Table(Name = "tb_Basc_LangTextItem")]
public class LangTextItem : AuditEntity<int>
{
    public int LangTextId { get; set; }
    public int LanguageId { get; set; }
    public string LangTextVal { get; set; } = "";
}
