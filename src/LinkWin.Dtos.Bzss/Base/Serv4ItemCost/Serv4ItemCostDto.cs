namespace LinkWin.Dtos.Bzss.Base;

public class Serv4ItemCostDto
{
    public int Id { get; set; }
    public int ServKindId { get; set; }
    public int ServItemId { get; set; }
    public int FeeItemId { get; set; }
    public int SortIndex { get; set; }
    public int PayType { get; set; }
    public int? ServStatusId { get; set; }
    public bool IsNecessary { get; set; }
    public string? Remark { get; set; }
    public bool IsDeleted { get; set; }
    public int CreatorId { get; set; }
    public string CreatorNic { get; set; } = "";
    public DateTime CreateTime { get; set; }
    public int? UpdaterId { get; set; }
    public string? UpdaterNic { get; set; }
    public DateTime? UpdateTime { get; set; }
    public int? DeleterId { get; set; }
    public string? DeleterNic { get; set; }
    public DateTime? DeleteTime { get; set; }
}
