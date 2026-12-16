namespace LinkWin.Dtos.Bzss.Base;

public class Serv3NameUpdateDto
{
    public long ServKindId { get; set; }
    public long[]? ServItemIds { get; set; }
    public string Code { get; set; } = "";
    public string NameEn { get; set; } = "";
    public string NameCn { get; set; } = "";
    public int SortIndex { get; set; }
    public bool IsSale { get; set; }
    public bool IsBuy { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; }
}
