using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Base.Base;

[Table(Name = "tb_Base_Currency")]
public class Currency : ReferenceRow
{
    public string Code { get; set; } = "";

    public string Name { get; set; } = "";

    public string Symbol { get; set; } = "";

    public string? Remark { get; set; }
}
