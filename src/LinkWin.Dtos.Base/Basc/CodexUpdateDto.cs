namespace LinkWin.Dtos.Base.Basc;

public class CodexUpdateDto
{
    public string Code { get; set; } = "";
    public string Name { get; set; } = "";
    public string Prefix { get; set; } = "";
    public string? DatePart { get; set; }
    public string NumBreak { get; set; } = "";
    public byte NumLength { get; set; }
    public int NumStart { get; set; }
    public int? NumLast { get; set; }
    public string? DateLast { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; }
}
