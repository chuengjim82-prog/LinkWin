using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Base_CsReceiver")]
public class CsReceiver : AuditEntity<int>
{
    public int CustomerId { get; set; }

    public int CountryId { get; set; }

    public string Contact { get; set; } = "";

    public string Phone { get; set; } = "";

    public string Address { get; set; } = "";

    public bool IsActived { get; set; }

    public string? Remark { get; set; }
}
