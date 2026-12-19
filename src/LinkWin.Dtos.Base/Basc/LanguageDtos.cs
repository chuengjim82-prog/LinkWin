using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Base.Basc;

public class TextQuery : PagedQuery
{
    public long AreaId { get; set; }
    public long? MissingLanguageId { get; set; }
}

public record LanguageApp(long Id, string Name);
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
    public long Id { get; set; }
}

public class LangAreaInput
{
    public long AppsId { get; set; }
    public long ParentId { get; set; }
    public string AreaCode { get; set; } = "";
    public string AreaName { get; set; } = "";
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
}

public class LangAreaDto : LangAreaInput
{
    public long Id { get; set; }
}

public class LangTextInput
{
    public long AreaId { get; set; }
    public string TextCode { get; set; } = "";
    public string TextName { get; set; } = "";
    public string DefaultVal { get; set; } = "";
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
    public Dictionary<long, string?> Translations { get; set; } = new();
}

public class LangTextDto : LangTextInput
{
    public long Id { get; set; }
}
