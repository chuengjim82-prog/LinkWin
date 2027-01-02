namespace LinkWin.Dtos.Bzss.Base;

public class DlvRouteCreateDto
{
    public string Code { get; set; } = "";
    public Dictionary<string, string?> Names { get; set; } = new();
    public int CountryId { get; set; }
    public int PodPortId { get; set; }
    public int DestCityId { get; set; }
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; } = true;
}
