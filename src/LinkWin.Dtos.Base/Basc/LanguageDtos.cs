using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;

namespace LinkWin.Dtos.Base.Basc;

public class TextQuery : PagedQuery
{
    public int AreaId { get; set; }
    public int? MissingLanguageId { get; set; }
}

public record LanguageApp(int Id, string Name);
public record LanguageCatalog(List<LanguageApp> Apps, List<LanguageDto> Languages, List<LangAreaDto> Areas);

public class LanguageInput
{
    public string LangCode { get; set; } = "";
    public string LngNameCn { get; set; } = "";
    public string LngNameNl { get; set; } = "";
    public bool IsDefault { get; set; }
    public bool IsFromRtl { get; set; }
    public bool IsActived { get; set; }
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
}

public class LanguageDto : LanguageInput
{
    public int Id { get; set; }
}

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

public class LangAreaDto : LangAreaInput
{
    public bool HasTexts { get; set; }
    public int Id { get; set; }
}

public class LangTextInput
{
    public int AreaId { get; set; }
    public string TextCode { get; set; } = "";
    public string TextName { get; set; } = "";
    public string DefaultVal { get; set; } = "";
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
    public Dictionary<int, string?> Translations { get; set; } = new();
}

public class LangTextDto : LangTextInput
{
    public int Id { get; set; }
}
