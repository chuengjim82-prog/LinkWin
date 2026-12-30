namespace LinkWin.Dtos.Bzss.Base;

public class Serv4ItemAttnCreateDto
{
    public int ServKindId { get; set; }
    public int ServTypeId { get; set; }
    public int ServAttnId { get; set; }
    public int ServItemId { get; set; }
    public int? ServStatusId { get; set; }
    public int SortIndex { get; set; }
    public bool IsNeedful { get; set; } = true;
    public bool NeAudit { get; set; }
    public string? Remark { get; set; }
}
