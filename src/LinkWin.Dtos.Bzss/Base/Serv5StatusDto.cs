using LinkWin.Core.Localization;

namespace LinkWin.Dtos.Bzss.Base;

public class Serv5StatusDto : IDataNameDto
{
    public int Id { get; set; }
    public int NameLtId { get; set; }
    public string DisplayName { get; set; } = "";
    public IReadOnlyDictionary<string, string> Names { get; set; } = new Dictionary<string, string>();
    public int ServKindId { get; set; }
    public int ServTypeId { get; set; }
    public int ServItemId { get; set; }
    public int ParentId { get; set; }
    public int NxStatusiY { get; set; }
    public int NxStatusiN { get; set; }
    public bool CanCancel { get; set; }
    public byte StatusLevel { get; set; }
    public int ObjectType { get; set; }
    public int Statusi { get; set; }
    public string Statuss { get; set; } = "";
    public string? DisColor { get; set; }
    public byte SortIndex { get; set; }
    public bool IsVisibled { get; set; }
    public bool IsFinished { get; set; }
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
