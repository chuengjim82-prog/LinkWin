namespace LinkWin.Dtos.Base.Basc;

public class ParameterCreateDto
{
    public int AppsId { get; set; }
    public string ParamCode { get; set; } = "";
    public string ParamName { get; set; } = "";
    public string? ParamValue { get; set; }
    public string? ParamType { get; set; }
    public bool IsSysParam { get; set; }
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
}
