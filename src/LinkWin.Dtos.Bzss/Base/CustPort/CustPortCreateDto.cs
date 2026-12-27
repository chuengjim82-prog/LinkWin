namespace LinkWin.Dtos.Bzss.Base;

public class CustPortCreateDto
{
    public int Num { get; set; }
    public string Code { get; set; } = "";
    public Dictionary<string, string?> Names { get; set; } = new();
    public int CountryId { get; set; }
    public string PortType { get; set; } = "";
    public int SortIndex { get; set; }
    public string? Contact { get; set; }
    public string? Phone { get; set; }
    public string? Address { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; } = true;
}
