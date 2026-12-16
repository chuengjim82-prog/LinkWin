namespace LinkWin.Dtos.Bzss.Base;

public class Serv4ItemCostUpdateDto
{
    public long ServItemId { get; set; }
    public long FeeItemId { get; set; }
    public int SortIndex { get; set; }
    public int PayType { get; set; }
    public bool IsNecessary { get; set; }
    public string? Remark { get; set; }
}
