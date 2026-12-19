namespace LinkWin.Dtos.Base.Auth;

public class CrudItemCreateDto
{
    public int? CrudId { get; set; }
    public int ParentId { get; set; }
    public string Method { get; set; } = "";
    public string? ApiPath { get; set; }
    public string? Remark { get; set; }
}
