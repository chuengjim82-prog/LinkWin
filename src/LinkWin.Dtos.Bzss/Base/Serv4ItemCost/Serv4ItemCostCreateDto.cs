namespace LinkWin.Dtos.Bzss.Base;

public class Serv4ItemCostCreateDto
{
    public int ServKindId { get; set; }
    public int ServItemId { get; set; }
    public int FeeItemId { get; set; }
    public int SortIndex { get; set; }
    public int PayType { get; set; }
    public int? ServStatusId { get; set; }
    public bool IsNecessary { get; set; }
    public string? Remark { get; set; }
}
