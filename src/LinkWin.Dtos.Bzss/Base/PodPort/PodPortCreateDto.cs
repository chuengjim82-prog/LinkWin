namespace LinkWin.Dtos.Bzss.Base;

public class PodPortCreateDto
{
    public string Code { get; set; } = "";
    public Dictionary<string, string?> Names { get; set; } = new();
    public int CountryId { get; set; }
    public int CityId { get; set; }
    public int SortIndex { get; set; }
    public string? Contact { get; set; }
    public string? Phone { get; set; }
    public string? Address { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; } = true;
}
