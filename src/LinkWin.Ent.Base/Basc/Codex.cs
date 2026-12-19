using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Basc;

[Table(Name = "tb_Basc_Codex")]
public class Codex : AuditEntity<int>
{
    public string Code { get; set; } = "";

    public string Name { get; set; } = "";

    public string Prefix { get; set; } = "";

    public string? DatePart { get; set; }

    public string NumBreak { get; set; } = "";

    public byte NumLength { get; set; }

    public int NumStart { get; set; }

    public int? NumLast { get; set; }

    public string? DateLast { get; set; }

    public string? Remark { get; set; }

    public bool IsActived { get; set; }
}
