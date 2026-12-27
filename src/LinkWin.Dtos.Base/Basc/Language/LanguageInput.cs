namespace LinkWin.Dtos.Base.Basc;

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
