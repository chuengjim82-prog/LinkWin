using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Base_Serv2Type")]
public class Serv2Type : CatalogRow
{
    public int ServKindId { get; set; }
    public byte DetailType { get; set; }

    public int? SortIndex { get; set; }

    public string? Remark { get; set; }

    public bool IsActived { get; set; }
}
