namespace LinkWin.Dtos.Bzss.Base;

public class FeeUnitCreateDto
{
    public string NameEn { get; set; } = "";
    public string NameCn { get; set; } = "";
    public string NameAr { get; set; } = "";
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; }
}
