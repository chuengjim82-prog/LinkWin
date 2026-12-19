using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Finis_FeeItem")]
public class FeeItem : AuditEntity<int>
{
    public string NameEn { get; set; } = "";

    public string NameCn { get; set; } = "";

    [Column(Name = "NameAR")]
    public string NameAr { get; set; } = "";

    public int SortIndex { get; set; }

    public int FeeUnitId { get; set; }

    public string? SuppType { get; set; }

    public bool IsReimb { get; set; }

    public bool IsSale { get; set; }

    public bool IsBuy { get; set; }

    public string? Remark { get; set; }

    public bool IsActived { get; set; }
}
