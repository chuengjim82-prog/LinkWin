using LinkWin.Core.Localization;

namespace LinkWin.Dtos.Bzss.Base;

public class DlvStationOptionDto : IDataNameDto
{
    public int Id { get; set; }
    public string? Code { get; set; }
    public int NameLtId { get; set; }
    public int? CityNameLtId { get; set; }
    public IReadOnlyDictionary<string, string>? CityNames { get; set; }
    public string DisplayName { get; set; } = "";
    public IReadOnlyDictionary<string, string> Names { get; set; } = new Dictionary<string, string>();
}
