namespace LinkWin.Dtos.Base.Basc;

public class LangItemInput
{
    public int AreaId { get; set; }
    public string TextCode { get; set; } = "";
    public string TextName { get; set; } = "";
    public string DefaultVal { get; set; } = "";
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
    public Dictionary<int, string?> Translations { get; set; } = new();
}
