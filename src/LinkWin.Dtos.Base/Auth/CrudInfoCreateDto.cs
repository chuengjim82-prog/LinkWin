namespace LinkWin.Dtos.Base.Auth;

public class CrudInfoCreateDto
{
    public int AppsId { get; set; }
    // 旧客户端省略字段时保留关联，显式清空时存 0。
    private int? _dataInfoId;
    public int? DataInfoId
    {
        get => _dataInfoId;
        set => _dataInfoId = value ?? 0;
    }
    public int ParentId { get; set; }
    public Dictionary<string, string?> Names { get; set; } = new();
    public string CrudCode { get; set; } = "";
    public byte CrudType { get; set; }
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
}
