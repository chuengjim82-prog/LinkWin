using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Finis_FeeUnit")]
public class FeeUnit : AuditEntity<int>
{
    [Column(Name = "NameEN")]
    public string NameEn { get; set; } = "";

    [Column(Name = "NameCN")]
    public string NameCn { get; set; } = "";

    [Column(Name = "NameAR")]
    public string NameAr { get; set; } = "";

    public int SortIndex { get; set; }

    public string? Remark { get; set; }

    public bool IsActived { get; set; }
}
