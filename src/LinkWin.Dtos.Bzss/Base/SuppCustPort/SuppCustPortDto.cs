namespace LinkWin.Dtos.Bzss.Base;

public class SuppCustPortDto
{
    public int Id { get; set; }
    public string Code { get; set; } = "";
    public string NameEn { get; set; } = "";
    public string NameCn { get; set; } = "";
    public string NameLc { get; set; } = "";
    public int CountryId { get; set; }
    public string SuppType { get; set; } = "";
    public bool IsActived { get; set; }
}
