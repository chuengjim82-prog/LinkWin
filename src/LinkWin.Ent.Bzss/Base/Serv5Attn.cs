using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Base_Serv5Attn")]
public class Serv5Attn : AuditEntity<int>
{
    public int ServKindId { get; set; }

    public string AttnType { get; set; } = "";

    public int NameLtId { get; set; }
    public string? NameLtCn { get; set; }

    public string FileType { get; set; } = "";

    public int SortIndex { get; set; }

    public bool IsActived { get; set; } = true;
    public bool NeExtract { get; set; }
    public string? OcrAction { get; set; }

    public string? Remark { get; set; }
}
