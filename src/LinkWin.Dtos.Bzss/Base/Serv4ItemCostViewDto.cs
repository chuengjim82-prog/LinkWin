namespace LinkWin.Dtos.Bzss.Base;

public class Serv4ItemCostViewDto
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
    public string ServItemCode { get; set; } = "";
    public string ServItemNameEn { get; set; } = "";
    public string ServItemNameCn { get; set; } = "";
    public int? ServItemIndex { get; set; }
    public string FeeItemNameEn { get; set; } = "";
    public string FeeItemNameCn { get; set; } = "";
    public string FeeItemUnit { get; set; } = "";
    public string? SuppType { get; set; }
    public bool? IsReimb { get; set; }
    public bool IsSale { get; set; }
    public bool IsBuy { get; set; }
}
