namespace LinkWin.Dtos.Base.Auth;

public class CrudRoleUserDto
{
    public int Id { get; set; }
    [System.Text.Json.Serialization.JsonPropertyName("roleId")]
    public int CrudRoleId { get; set; }
    [System.Text.Json.Serialization.JsonPropertyName("userId")]
    public int AuthUserId { get; set; }
    public DateTime? BegDate { get; set; }
    public DateTime? EndDate { get; set; }
    public bool IsDeleted { get; set; }
    public int CreatorId { get; set; }
    public string CreatorNic { get; set; } = "";
    public DateTime CreateTime { get; set; }
    public int? DeleterId { get; set; }
    public string? DeleterNic { get; set; }
    public DateTime? DeleteTime { get; set; }
}
