namespace LinkWin.Dtos.Bzss.Base;

public class FeeItemCreateDto
{
    public Dictionary<string, string?> Names { get; set; } = new();
    public int SortIndex { get; set; }
    public int FeeUnitId { get; set; }
    public string? SuppType { get; set; }
    public bool IsReimb { get; set; }
    public bool IsSale { get; set; }
    public bool IsBuy { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; }
}
