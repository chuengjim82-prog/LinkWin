using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Base_Serv4Item")]
public class Serv4Item : CatalogRow
{
    public int ServKindId { get; set; }

    public int? SortIndex { get; set; }

    public string? Remark { get; set; }

    public bool IsActived { get; set; }
}
