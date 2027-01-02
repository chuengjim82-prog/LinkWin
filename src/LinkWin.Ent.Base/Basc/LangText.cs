using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Basc;

[Table(Name = "tb_Basc_LangText")]
public class LangText : AuditEntity<int>
{
    public int LangItemId { get; set; }
    public int LanguageId { get; set; }
    public string LangTextVal { get; set; } = "";
}
