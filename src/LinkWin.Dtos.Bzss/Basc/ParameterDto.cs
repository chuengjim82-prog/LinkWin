namespace LinkWin.Dtos.Bzss.Basc;

public class ParameterDto
{
    public int Id { get; set; }
    public string? ParamName { get; set; }
    public string? ParamValue { get; set; }
    public string? ParamType { get; set; }
    public bool? IsSysParam { get; set; }
    public int? SortIndex { get; set; }
    public string? Remark { get; set; }
    public bool? IsDeleted { get; set; }
    public int? CreatorId { get; set; }
    public string? CreatorNic { get; set; }
    public DateTime? CreateTime { get; set; }
    public int? UpdaterId { get; set; }
    public string? UpdaterNic { get; set; }
    public DateTime? UpdateTime { get; set; }
    public int? DeleterId { get; set; }
    public string? DeleterNic { get; set; }
    public DateTime? DeleteTime { get; set; }
}
