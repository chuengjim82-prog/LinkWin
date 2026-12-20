namespace LinkWin.Dtos.Bzss.Order;

public class DefStatusCreateDto
{
    public Dictionary<string, string?> Names { get; set; } = new();
    public int? ServKindId { get; set; }
    public int? ServTypeId { get; set; }
    public byte StatusLevel { get; set; }
    public int ObjectType { get; set; }
    [System.Text.Json.Serialization.JsonRequired]
    public byte Statusi { get; set; }
    public string Statuss { get; set; } = "";
    public string? DisColor { get; set; }
    public byte SortIndex { get; set; }
    public bool IsVisibled { get; set; }
    public bool IsFinished { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; }
}
