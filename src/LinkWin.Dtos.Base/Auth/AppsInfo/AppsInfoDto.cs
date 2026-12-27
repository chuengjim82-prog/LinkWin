using LinkWin.Core.Localization;

namespace LinkWin.Dtos.Base.Auth;

public class AppsInfoDto : IDataNameDto
{
    public int Id { get; set; }
    public string? AppsCode { get; set; }
    public int NameLtId { get; set; }
    public string DisplayName { get; set; } = "";
    public IReadOnlyDictionary<string, string> Names { get; set; } = new Dictionary<string, string>();
    public string? AppsName { get; set; }
    public string AppKey { get; set; } = "";
    public string AppSecret { get; set; } = "";
    public string? WebUrl { get; set; }
    public int? SortIndex { get; set; }
    public string? Remark { get; set; }
    public bool IsDeleted { get; set; }
    public int CreatorId { get; set; }
    public string CreatorNic { get; set; } = "";
    public DateTime CreateTime { get; set; }
    public int? UpdaterId { get; set; }
    public string? UpdaterNic { get; set; }
    public DateTime? UpdateTime { get; set; }
    public int? DeleterId { get; set; }
    public string? DeleterNic { get; set; }
    public DateTime? DeleteTime { get; set; }
}
