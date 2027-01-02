using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Base_DlvStation")]
public class DlvStation : AuditEntity<int>
{
    public int DlvRouteId { get; set; }
    public int CityStationId { get; set; }
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; }
}
