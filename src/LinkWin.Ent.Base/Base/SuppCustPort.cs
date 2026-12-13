using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Base.Base;

[Table(Name = "vw_Base_SuppCustPort", DisableSyncStructure = true)]
public class SuppCustPort
{
    [Column(IsPrimary = true, Name = "Id")]
    public long Id { get; set; }

    [Column(Name = "Code")]
    public string Code { get; set; } = "";

    [Column(Name = "NameEn")]
    public string NameEn { get; set; } = "";

    [Column(Name = "NameCn")]
    public string NameCn { get; set; } = "";

    [Column(Name = "NameLc")]
    public string NameLc { get; set; } = "";

    [Column(Name = "CountryId")]
    public long CountryId { get; set; }

    [Column(Name = "SuppType")]
    public string SuppType { get; set; } = "";

    [Column(Name = "Contact")]
    public string? Contact { get; set; }

    [Column(Name = "Phone")]
    public string? Phone { get; set; }

    [Column(Name = "WebUrl")]
    public string? WebUrl { get; set; }

    [Column(Name = "Address")]
    public string? Address { get; set; }

    [Column(Name = "Remark")]
    public string? Remark { get; set; }

    [Column(Name = "IsActived")]
    public bool IsActived { get; set; }
}
