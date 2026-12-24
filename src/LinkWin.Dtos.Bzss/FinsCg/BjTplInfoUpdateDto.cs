namespace LinkWin.Dtos.Bzss.FinsCg;

public class BjTplInfoUpdateDto
{
    public string BjCode { get; set; } = "";
    public string BjName { get; set; } = "";
    public int ServKindId { get; set; }
    public int? ServTypeId { get; set; }
    public int? ServNameId { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; }
}
