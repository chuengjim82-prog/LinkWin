namespace LinkWin.Dtos.Bzss.Basc;

public class ParameterDto
{
    public long Id { get; set; }
    public string? ParamName { get; set; }
    public string? ParamValue { get; set; }
    public string? ParamType { get; set; }
    public bool? IsSysParam { get; set; }
    public int? SortIndex { get; set; }
    public string? Remark { get; set; }
    public bool? IsDeleted { get; set; }
    public long? CreatorId { get; set; }
    public string? CreatorNic { get; set; }
    public DateTime? CreateTime { get; set; }
    public long? UpdaterId { get; set; }
    public string? UpdaterNic { get; set; }
    public DateTime? UpdateTime { get; set; }
    public long? DeleterId { get; set; }
    public string? DeleterNic { get; set; }
    public DateTime? DeleteTime { get; set; }
}
