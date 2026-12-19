using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "tb_Base_Serv1Kind")]
public class Serv1Kind : CatalogRow
{
    public int SortIndex { get; set; }

    public string? Remark { get; set; }

    public bool IsActived { get; set; }
}
