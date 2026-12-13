namespace LinkWin.Dtos.Base.Base;

public class SuppCustPortDto
{
    public long Id { get; set; }
    public string Code { get; set; } = "";
    public string NameEn { get; set; } = "";
    public string NameCn { get; set; } = "";
    public string NameLc { get; set; } = "";
    public long CountryId { get; set; }
    public string SuppType { get; set; } = "";
    public bool IsActived { get; set; }
}
