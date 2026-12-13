namespace LinkWin.Dtos.Base.Base;

public class ServCostCreateDto
{
    public long ServTypeId { get; set; }
    public long FeeItemId { get; set; }
    public int SortIndex { get; set; }
    public int PayType { get; set; }
    public bool IsNecessary { get; set; }
    public string? Remark { get; set; }
}
