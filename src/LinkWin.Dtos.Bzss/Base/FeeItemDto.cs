using LinkWin.Core.Localization;

namespace LinkWin.Dtos.Bzss.Base;

public class FeeItemDto : IDataNameDto
{
    public int Id { get; set; }
    public int NameLtId { get; set; }
    public string DisplayName { get; set; } = "";
    public IReadOnlyDictionary<string, string> Names { get; set; } = new Dictionary<string, string>();
    public int SortIndex { get; set; }
    public int FeeUnitId { get; set; }
    public string? SuppType { get; set; }
    public bool IsReimb { get; set; }
    public bool IsSale { get; set; }
    public bool IsBuy { get; set; }
    public string? Remark { get; set; }
    public bool IsActived { get; set; }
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
