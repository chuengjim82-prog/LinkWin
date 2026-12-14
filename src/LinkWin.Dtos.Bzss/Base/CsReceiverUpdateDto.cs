namespace LinkWin.Dtos.Bzss.Base;

public class CsReceiverUpdateDto
{
    public long CustomerId { get; set; }
    public long CountryId { get; set; }
    public string Contact { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Address { get; set; } = "";
    public bool IsActived { get; set; }
    public string? Remark { get; set; }
}
