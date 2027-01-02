namespace LinkWin.Dtos.Bzss.Base;

public class DlvStationDto
{
    public int Id { get; set; }
    public int DlvRouteId { get; set; }
    public int CityStationId { get; set; }
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; }
    public DlvStationOptionDto? Route { get; set; }
    public DlvStationOptionDto? Station { get; set; }
    public bool IsDeleted { get; set; }
    public int CreatorId { get; set; }
    public string CreatorNic { get; set; } = "";
    public DateTime CreateTime { get; set; }
    public int? UpdaterId { get; set; }
    public string? UpdaterNic { get; set; }
    public DateTime? UpdateTime { get; set; }
    public int? DeleterId { get; set; }
    public string? DeleterNic { get; set; }
    public DateTime? DeleteTime { get; set; }
}
