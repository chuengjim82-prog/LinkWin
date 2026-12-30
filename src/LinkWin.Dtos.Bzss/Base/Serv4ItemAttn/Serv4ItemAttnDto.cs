using LinkWin.Core.Localization;

namespace LinkWin.Dtos.Bzss.Base;

public class Serv4ItemAttnDto : IDataNameDto
{
    public int Id { get; set; }
    public int ServKindId { get; set; }
    public int ServTypeId { get; set; }
    public int ServAttnId { get; set; }
    public int ServItemId { get; set; }
    public int? ServStatusId { get; set; }
    public string? ServStatusCode { get; set; }
    public string? ServStatusDisplayName { get; set; }
    public IReadOnlyDictionary<string, string> ServStatusNames { get; set; } = new Dictionary<string, string>();
    public string AttnType { get; set; } = "";
    public int NameLtId { get; set; }
    public string DisplayName { get; set; } = "";
    public IReadOnlyDictionary<string, string> Names { get; set; } = new Dictionary<string, string>();
    public string FileType { get; set; } = "";
    public int SortIndex { get; set; }
    public bool IsNeedful { get; set; } = true;
    public bool NeAudit { get; set; }
    public bool NeExtract { get; set; }
    public string? OcrAction { get; set; }
    public string? Remark { get; set; }
    public bool IsDeleted { get; set; }
    public int CreatorId { get; set; }
    public string CreatorNic { get; set; } = "";
    public DateTime? CreateTime { get; set; }
    public int? UpdaterId { get; set; }
    public string? UpdaterNic { get; set; }
    public DateTime? UpdateTime { get; set; }
    public int? DeleterId { get; set; }
    public string? DeleterNic { get; set; }
    public DateTime? DeleteTime { get; set; }
}
