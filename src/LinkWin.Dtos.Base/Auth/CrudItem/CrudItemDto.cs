namespace LinkWin.Dtos.Base.Auth;

public class CrudItemDto
{
    public int Id { get; set; }
    public int CrudInfoId { get; set; }
    public int ParentId { get; set; }
    public string Method { get; set; } = "";
    public string Action { get; set; } = "";
    public string ApiPath { get; set; } = "";
    public string? Remark { get; set; }
    public bool IsDeleted { get; set; }
    public int CreatorId { get; set; }
    public string CreatorNic { get; set; } = "";
    public DateTime CreateTime { get; set; }
    public int? UpdaterId { get; set; }
    public string? UpdaterNic { get; set; }
    public DateTime? UpdateTime { get; set; }
    public int? DeleterId { get; set; }
    public string? DeleterNic { get; set; }
    public DateTime? DeleteTime { get; set; }
}
