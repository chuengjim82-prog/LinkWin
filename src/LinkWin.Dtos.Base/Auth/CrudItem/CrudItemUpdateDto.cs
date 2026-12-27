namespace LinkWin.Dtos.Base.Auth;

public class CrudItemUpdateDto
{
    public int CrudInfoId { get; set; }
    public int ParentId { get; set; }
    public string Method { get; set; } = "";
    public string Action { get; set; } = "";
    public string ApiPath { get; set; } = "";
    public string? Remark { get; set; }
}
