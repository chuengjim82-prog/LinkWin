namespace LinkWin.Dtos.Base.Auth;

public class CrudRoleUserCreateDto
{
    [System.Text.Json.Serialization.JsonPropertyName("roleId")]
    public int CrudRoleId { get; set; }
    [System.Text.Json.Serialization.JsonPropertyName("userId")]
    public int AuthUserId { get; set; }
    public DateTime? BegDate { get; set; }
    public DateTime? EndDate { get; set; }
}
