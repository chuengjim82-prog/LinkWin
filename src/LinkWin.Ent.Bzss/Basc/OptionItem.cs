using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.Basc;

[Table(Name = "tb_Basc_OptionItem")]
public class OptionItem : NullableTimeAuditEntity<int>
{
    public int KindId { get; set; }

    public string ItemCode { get; set; } = "";

    [Column(Name = "NameEN")]
    public string? NameEn { get; set; }

    [Column(Name = "NameCN")]
    public string NameCn { get; set; } = "";

    [Column(Name = "NameAR")]
    public string? NameAr { get; set; }

    public int SortIndex { get; set; }

    public string? Remark { get; set; }
}
