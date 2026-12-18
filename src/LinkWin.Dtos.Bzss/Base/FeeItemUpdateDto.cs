namespace LinkWin.Dtos.Bzss.Base;

public class FeeItemUpdateDto
{
    public string NameEn { get; set; } = "";
    public string NameCn { get; set; } = "";
    public string NameAr { get; set; } = "";
    public int SortIndex { get; set; }
    public int FeeUnitId { get; set; }
    public string? SuppType { get; set; }
    public bool IsReimb { get; set; }
    public bool IsSale { get; set; }
    public bool IsBuy { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; }
}
