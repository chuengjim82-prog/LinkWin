using FreeSql.DataAnnotations;
using LinkWin.Core.Localization;
using LinkWin.Entity;

namespace LinkWin.Ent.Base.Basc;

[Table(Name = "tb_Basc_LangArea")]
public class LangArea : AuditEntity<int>
{
    [Column(MapType = typeof(byte))]
    public LangAreaType AreaType { get; set; }
    public int AppsId { get; set; }
    public int ParentId { get; set; }
    public string AreaCode { get; set; } = "";
    public string AreaName { get; set; } = "";
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
}
