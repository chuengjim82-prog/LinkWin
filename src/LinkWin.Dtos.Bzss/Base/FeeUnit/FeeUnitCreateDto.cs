namespace LinkWin.Dtos.Bzss.Base;

public class FeeUnitCreateDto
{
    public Dictionary<string, string?> Names { get; set; } = new();
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; }
}
