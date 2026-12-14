namespace LinkWin.Dtos.Bzss.Base;

public class CustomerCreateDto
{
    public string Code { get; set; } = "";
    public string NameEn { get; set; } = "";
    public string NameCn { get; set; } = "";
    public long CountryId { get; set; }
    public string? CityName { get; set; }
    public string? Contact { get; set; }
    public string? Phone { get; set; }
    public string? Email { get; set; }
    public string? Address { get; set; }
    public long? SaleManId { get; set; }
    public long? MercherId { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; }
}
