namespace LinkWin.Dtos.Base.Base;

public class CityDto : ReferenceNameDto
{
    public int Id { get; set; }
    public string NameEn { get; set; } = "";
    public string NameLc { get; set; } = "";
    public int CountryId { get; set; }
    public string? Remark { get; set; }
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
