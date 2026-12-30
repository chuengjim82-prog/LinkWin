namespace LinkWin.Dtos.Bzss.Base;

public class Serv4ItemCostBatchCreateDto
{
    public int ServKindId { get; set; }
    public int ServItemId { get; set; }
    public required int PayType { get; set; }
    public int? ServStatusId { get; set; }
    public int[] FeeItemIds { get; set; } = [];
}
