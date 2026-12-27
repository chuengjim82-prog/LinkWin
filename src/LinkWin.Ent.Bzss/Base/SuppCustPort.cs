using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Bzss.Base;

[Table(Name = "vw_Base_SuppCustPort", DisableSyncStructure = true)]
public class SuppCustPort
{
    [Column(IsPrimary = true)]
    public int Id { get; set; }

    public string Code { get; set; } = "";

    public int NameLtId { get; set; }

    public string NameEn { get; set; } = "";

    public string NameCn { get; set; } = "";

    public string NameLc { get; set; } = "";

    public int CountryId { get; set; }

    public string SuppType { get; set; } = "";

    public string? Contact { get; set; }

    public string? Phone { get; set; }

    public string? WebUrl { get; set; }

    public string? Address { get; set; }

    public string? Remark { get; set; }

    public bool IsActived { get; set; }
}
