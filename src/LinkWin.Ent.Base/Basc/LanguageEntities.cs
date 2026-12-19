using FreeSql.DataAnnotations;
using LinkWin.Core.Entities;

namespace LinkWin.Ent.Base.Basc;

public abstract class LanguageRecord : IAuditEntity
{
    [Column(IsPrimary = true, IsIdentity = true)]
    public long Id { get; set; }
    public bool IsDeleted { get; set; }
    public long CreatorId { get; set; }
    public string CreatorNic { get; set; } = "";
    public DateTime CreateTime { get; set; }
    public long? UpdaterId { get; set; }
    public string? UpdaterNic { get; set; }
    public DateTime? UpdateTime { get; set; }
    public long? DeleterId { get; set; }
    public string? DeleterNic { get; set; }
    public DateTime? DeleteTime { get; set; }
}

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
    public long AppsId { get; set; }
    public long ParentId { get; set; }
    public string AreaCode { get; set; } = "";
    public string AreaName { get; set; } = "";
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
}

[Table(Name = "tb_Basc_LangText")]
public class LangText : LanguageRecord
{
    public long AreaId { get; set; }
    public string TextCode { get; set; } = "";
    public string TextName { get; set; } = "";
    public string DefaultVal { get; set; } = "";
    public int SortIndex { get; set; }
    public string? Remark { get; set; }
}

[Table(Name = "tb_Basc_LangTextItem")]
public class LangTextItem : LanguageRecord
{
    public long LangTextId { get; set; }
    public long LanguageId { get; set; }
    public string LangTextVal { get; set; } = "";
}
