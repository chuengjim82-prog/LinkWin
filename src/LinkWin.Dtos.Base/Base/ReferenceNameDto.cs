namespace LinkWin.Dtos.Base.Base;

public abstract class ReferenceNameDto
{
    public int? NameLtId { get; set; }
    public string DisplayName { get; set; } = "";
    public IReadOnlyDictionary<string, string> Names { get; set; } = new Dictionary<string, string>();
}
