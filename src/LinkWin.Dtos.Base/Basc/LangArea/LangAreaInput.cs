using LinkWin.Core.Localization;

namespace LinkWin.Dtos.Base.Basc;

public class LangAreaInput
{
    public LangAreaType AreaType { get; set; }
    public int AppsId { get; set; }
    public int ParentId { get; set; }
    public string AreaCode { get; set; } = "";
    public string AreaName { get; set; } = "";
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
}
