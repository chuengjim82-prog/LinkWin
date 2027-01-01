namespace LinkWin.Dtos.Bzss.Base;

public class FeeItemXBatchCreateDto
{
    public int ServKindId { get; set; }
    [System.Text.Json.Serialization.JsonRequired]
    public bool IsCommon { get; set; } = true;
    public int[] ServTypeIds { get; set; } = [];
    public long ServItemId { get; set; }
    public int[] FeeItemIds { get; set; } = [];
    public string? Remark { get; set; }
}
