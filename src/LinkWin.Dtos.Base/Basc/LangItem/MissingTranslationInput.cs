namespace LinkWin.Dtos.Base.Basc;

public sealed class MissingTranslationInput
{
    public int ItemId { get; set; }
    public int LanguageId { get; set; }
    public string LangCode { get; set; } = "";
    public string Original { get; set; } = "";
    public string Translation { get; set; } = "";
}
