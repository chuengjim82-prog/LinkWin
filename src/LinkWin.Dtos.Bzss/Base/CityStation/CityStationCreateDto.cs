namespace LinkWin.Dtos.Bzss.Base;

public class CityStationCreateDto
{
    public Dictionary<string, string?> Names { get; set; } = new();
    public int CityId { get; set; }
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; }
}
