namespace LinkWin.Dtos.Bzss.Base;

public class DlvStationCreateDto
{
    public int DlvRouteId { get; set; }
    public int CityStationId { get; set; }
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; } = true;
}
