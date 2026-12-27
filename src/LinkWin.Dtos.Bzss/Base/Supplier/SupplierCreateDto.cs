namespace LinkWin.Dtos.Bzss.Base;

public class SupplierCreateDto
{
    public string Code { get; set; } = "";
    public Dictionary<string, string?> Names { get; set; } = [];
    public int CountryId { get; set; }
    public string[] SuppTypes { get; set; } = [];
    public int? SortIndex { get; set; }
    public string? Contact { get; set; }
    public string? Phone { get; set; }
    public string? WebUrl { get; set; }
    public string? Address { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; }
}
