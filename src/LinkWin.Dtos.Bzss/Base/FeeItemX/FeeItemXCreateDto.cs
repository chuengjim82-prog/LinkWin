namespace LinkWin.Dtos.Bzss.Base;

public class FeeItemXCreateDto
{
    public int ServKindId { get; set; }
    [System.Text.Json.Serialization.JsonRequired]
    public bool IsCommon { get; set; } = true;
    public int[] ServTypeIds { get; set; } = [];
    public long ServItemId { get; set; }
    public int FeeItemId { get; set; }
    public byte SortIndex { get; set; }
    public string? Remark { get; set; }
}
