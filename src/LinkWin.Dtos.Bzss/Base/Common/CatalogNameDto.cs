using LinkWin.Core.Localization;

namespace LinkWin.Dtos.Bzss.Base;

public abstract class CatalogNameDto : IDataNameDto
{
    public int NameLtId { get; set; }
    public string DisplayName { get; set; } = "";
    public IReadOnlyDictionary<string, string> Names { get; set; } = new Dictionary<string, string>();
}
