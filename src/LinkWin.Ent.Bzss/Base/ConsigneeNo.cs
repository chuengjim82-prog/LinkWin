using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Base_ConsigneeNo")]
public class ConsigneeNo : AuditEntity<int>
{
    public int ConsigneeId { get; set; }

    public int CustPortId { get; set; }

    public string AuthzNo { get; set; } = "";

    public DateTime BegDate { get; set; }

    public DateTime EndDate { get; set; }

    public int AuthzTypei { get; set; }

    public string AuthzTypes { get; set; } = "";

    public int AuthzExpi { get; set; }

    public string AuthzExps { get; set; } = "";

    public long? FormFileId { get; set; }

    public string? FileNameO { get; set; }

    public string? FileNameN { get; set; }

    public string? Remark { get; set; }

    public bool IsActived { get; set; }
}
