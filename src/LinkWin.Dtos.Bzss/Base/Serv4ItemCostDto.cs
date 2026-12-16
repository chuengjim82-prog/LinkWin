namespace LinkWin.Dtos.Bzss.Base;

public class Serv4ItemCostDto
{
    public long Id { get; set; }
    public long ServItemId { get; set; }
    public long FeeItemId { get; set; }
    public int SortIndex { get; set; }
    public int PayType { get; set; }
    public bool IsNecessary { get; set; }
    public string? Remark { get; set; }
    public bool IsDeleted { get; set; }
    public long CreatorId { get; set; }
    public string CreatorNic { get; set; } = "";
    public DateTime CreateTime { get; set; }
    public long? UpdaterId { get; set; }
    public string? UpdaterNic { get; set; }
    public DateTime? UpdateTime { get; set; }
    public long? DeleterId { get; set; }
    public string? DeleterNic { get; set; }
    public DateTime? DeleteTime { get; set; }
}
