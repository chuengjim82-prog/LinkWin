namespace LinkWin.Dtos.Base.Auth;

public class CrudInfoCreateDto
{
    public int ParentId { get; set; }
    public string? CrudName { get; set; }
    public string CrudCode { get; set; } = "";
    public int CrudType { get; set; }
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
}
