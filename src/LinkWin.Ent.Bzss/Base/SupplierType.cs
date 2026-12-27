using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Base_SuppType")]
public class SupplierType : AuditEntity<int>
{
    public int SupplierId { get; set; }
    public string SuppType { get; set; } = "";
    public bool IsActived { get; set; }
}
