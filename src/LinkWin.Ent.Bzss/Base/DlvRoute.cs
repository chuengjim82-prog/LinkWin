using FreeSql.DataAnnotations;
using LinkWin.Core.Localization;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Base_DlvRoute")]
public class DlvRoute : AuditEntity<int>, IDataNameRow
{
    public string Code { get; set; } = "";
    public int NameLtId { get; set; }
    public string? NameLtCn { get; set; }
    public int CountryId { get; set; }
    public int PodPortId { get; set; }
    public int DestCityId { get; set; }
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; }
}
