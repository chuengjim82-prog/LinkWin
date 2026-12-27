namespace LinkWin.Dtos.Base.Auth;

public class CrudRoleCrudDto
{
    public int Id { get; set; }
    public int CrudRoleId { get; set; }
    public int CrudInfoId { get; set; }
    public bool IsDeleted { get; set; }
    public int CreatorId { get; set; }
    public string CreatorNic { get; set; } = "";
    public DateTime CreateTime { get; set; }
    public int? DeleterId { get; set; }
    public string? DeleterNic { get; set; }
    public DateTime? DeleteTime { get; set; }
}
