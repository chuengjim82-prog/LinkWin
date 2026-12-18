namespace LinkWin.Dtos.Bzss.FinsXs;

public class BjTplInfoCreateDto
{
    public string BjCode { get; set; } = "";
    public string BjName { get; set; } = "";
    public long ServKindId { get; set; }
    public long? ServTypeId { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; }
}
