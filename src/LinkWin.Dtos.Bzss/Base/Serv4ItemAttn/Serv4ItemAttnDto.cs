using LinkWin.Core.Localization;

namespace LinkWin.Dtos.Bzss.Base;

public class Serv4ItemAttnDto : IDataNameDto
{
    public long Id { get; set; }
    public long ServItemId { get; set; }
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
