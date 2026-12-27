namespace LinkWin.Dtos.Bzss.Base;

public class Serv1KindCreateDto
{
    public string Code { get; set; } = "";
    public Dictionary<string, string?> Names { get; set; } = new();
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; }
}
