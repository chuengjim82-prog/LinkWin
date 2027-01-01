using LinkWin.Core.Entities;

namespace LinkWin.Core.Localization;

public interface IDataNameRow : IAuditEntity<int>, IUpdateAudit
{
    int NameLtId { get; set; }
    string? NameLtCn { get; set; }
}

public interface IDataNameDto
{
    int NameLtId { get; }
    string DisplayName { get; set; }
    IReadOnlyDictionary<string, string> Names { get; set; }
}
