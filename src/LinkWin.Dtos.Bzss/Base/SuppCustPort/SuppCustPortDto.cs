using LinkWin.Core.Localization;

namespace LinkWin.Dtos.Bzss.Base;

public class SuppCustPortDto : IDataNameDto
{
    public int Id { get; set; }
    public string Code { get; set; } = "";
    public int NameLtId { get; set; }
    public string DisplayName { get; set; } = "";
    public IReadOnlyDictionary<string, string> Names { get; set; } = new Dictionary<string, string>();
    public string NameEn { get; set; } = "";
    public string NameCn { get; set; } = "";
    public string NameLc { get; set; } = "";
    public int CountryId { get; set; }
    public string SuppType { get; set; } = "";
    public bool IsActived { get; set; }
}
