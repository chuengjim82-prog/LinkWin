namespace LinkWin.Dtos.Base.Basc;

public class CityCreateDto
{
    public Dictionary<string, string?> Names { get; set; } = new();
    public int CountryId { get; set; }
    public string? Remark { get; set; }
}
