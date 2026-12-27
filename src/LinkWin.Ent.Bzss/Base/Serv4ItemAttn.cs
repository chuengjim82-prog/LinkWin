using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Base_Serv4ItemAttn")]
public class Serv4ItemAttn : NullableTimeAuditEntity<long>
{
    public long ServItemId { get; set; }

    public string AttnType { get; set; } = "";

    public int? NameLtId { get; set; }

    public string FileType { get; set; } = "";

    public int SortIndex { get; set; }

    public bool IsNeedful { get; set; } = true;

    public bool NeAudit { get; set; }

    public bool NeExtract { get; set; }
    public string? OcrAction { get; set; }

    public string? Remark { get; set; }
}
