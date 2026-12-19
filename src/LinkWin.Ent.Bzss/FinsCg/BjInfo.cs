using FreeSql.DataAnnotations;
using LinkWin.Entity;

namespace LinkWin.Ent.Bzss.FinsCg;

[Table(Name = "tb_FinsCg_BjInfo")]
public class BjInfo : CreateDeleteEntity<int>
{
    public int Statusi { get; set; }

    public string Statuss { get; set; } = "";

    public string BjCode { get; set; } = "";

    public string BjName { get; set; } = "";

    public int CgBjTplId { get; set; }

    public int SupplierId { get; set; }

    public int ServKindId { get; set; }

    public int ServTypeId { get; set; }

    public string SettType { get; set; } = "";

    public string Currency { get; set; } = "";

    public DateTime QuoDate { get; set; }

    public DateTime BegDate { get; set; }

    public DateTime EndDate { get; set; }

    public string? Remark { get; set; }
}
