namespace LinkWin.Dtos.Bzss.Base;

public class ServicesViewDto
{
    public int Id { get; set; }
    public int ServItemId { get; set; }
    public int ServNameId { get; set; }
    public int? SortIndex { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; }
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
    public string ServItemCode { get; set; } = "";
    public string ServItemNameEn { get; set; } = "";
    public string ServItemNameCn { get; set; } = "";
    public int? ServItemIndex { get; set; }
    public string ServNameCode { get; set; } = "";
    public string ServNameNameEn { get; set; } = "";
    public string ServNameNameCn { get; set; } = "";
    public int? ServNameIndex { get; set; }
}
