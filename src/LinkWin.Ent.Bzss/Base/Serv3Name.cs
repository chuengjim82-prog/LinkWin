using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Base_Serv3Name")]
public class Serv3Name : CatalogRow
{
    public int ServKindId { get; set; }

    public int SortIndex { get; set; }

    public bool IsSale { get; set; }

    public bool IsBuy { get; set; }

    public string? Remark { get; set; }

    public bool IsActived { get; set; }
}
