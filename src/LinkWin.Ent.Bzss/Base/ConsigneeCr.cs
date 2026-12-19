using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Base_ConsigneeCr")]
public class ConsigneeCr : AuditEntity<int>
{
    public int? ConsigneeId { get; set; }

    public string? AttnType { get; set; }

    public long? FormFileId { get; set; }

    public string? FileNameO { get; set; }

    public string? FileNameN { get; set; }
}
