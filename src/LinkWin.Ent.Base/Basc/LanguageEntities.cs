using FreeSql.DataAnnotations;
using LinkWin.Entity;
using LinkWin.Core.Localization;

namespace LinkWin.Ent.Base.Basc;

public abstract class LanguageRecord : AuditEntity<int> { }

[Table(Name = "tb_Basc_Language")]
public class Language : LanguageRecord
{
    public string LangCode { get; set; } = "";
    public string LngNameCn { get; set; } = "";
    public string LngNameNl { get; set; } = "";
    public bool IsDefault { get; set; }
    public bool IsFromRtl { get; set; }
    public bool IsActived { get; set; }
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
}

[Table(Name = "tb_Basc_LangArea")]
public class LangArea : LanguageRecord
{
    [Column(MapType = typeof(byte))]
    public LangAreaType AreaType { get; set; }
    public int AppsId { get; set; }
    public int ParentId { get; set; }
    public string AreaCode { get; set; } = "";
    public string AreaName { get; set; } = "";
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
}

[Table(Name = "tb_Basc_LangText")]
public class LangText : LanguageRecord
{
    public int AreaId { get; set; }
    public string TextCode { get; set; } = "";
    public string TextName { get; set; } = "";
    public string DefaultVal { get; set; } = "";
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
}

[Table(Name = "tb_Basc_LangTextItem")]
public class LangTextItem : LanguageRecord
{
    public int LangTextId { get; set; }
    public int LanguageId { get; set; }
    public string LangTextVal { get; set; } = "";
}
