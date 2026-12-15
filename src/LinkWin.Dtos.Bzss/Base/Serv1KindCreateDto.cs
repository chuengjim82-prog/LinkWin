namespace LinkWin.Dtos.Bzss.Base;

public class Serv1KindCreateDto
{
    public string Code { get; set; } = "";
    public string NameEn { get; set; } = "";
    public string NameCn { get; set; } = "";
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; }
}
