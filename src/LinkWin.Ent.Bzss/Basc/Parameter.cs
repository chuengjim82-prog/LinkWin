using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Basc;

[Table(Name = "tb_Basc_Parameter")]
public class Parameter : NullableTimeAuditEntity<int>
{
    public string? ParamName { get; set; }

    public string? ParamValue { get; set; }

    public string? ParamType { get; set; }

    public bool? IsSysParam { get; set; }

    public int? SortIndex { get; set; }

    public string? Remark { get; set; }
}
