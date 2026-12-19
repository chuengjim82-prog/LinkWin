namespace LinkWin.Dtos.Base.Base;

public class CityCreateDto
{
    public string NameEn { get; set; } = "";
    public string NameLc { get; set; } = "";
    public int CountryId { get; set; }
    public string? Remark { get; set; }
}
