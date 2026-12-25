namespace LinkWin.Dtos.Base.Auth;

public class DataInfoCreateDto
{
    public int AppsId { get; set; }
    public int ParentId { get; set; }
    public Dictionary<string, string?> Names { get; set; } = new();
    public string DataCode { get; set; } = "";
    public byte DataType { get; set; }
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
}
