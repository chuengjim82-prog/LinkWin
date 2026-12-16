using FreeSql.DataAnnotations;
using LinkWin.Core.Entities;

namespace LinkWin.Ent.Bzss.FinsXs;

[Table(Name = "tb_FinsXs_BjTplItem")]
public class BjTplItem : IAuditEntity
{
    [Column(IsPrimary = true, IsIdentity = true, Name = "Id")]
    public long Id { get; set; }

    [Column(Name = "XsBjTplId")]
    public long XsBjTplId { get; set; }

    [Column(Name = "ServTypeId")]
    public long ServTypeId { get; set; }

    [Column(Name = "ServNameId")]
    public long ServNameId { get; set; }

    [Column(Name = "FeeItemId")]
    public long FeeItemId { get; set; }

    [Column(Name = "IsPayOn")]
    public bool IsPayOn { get; set; }

    [Column(Name = "BegQty")]
    public int BegQty { get; set; }

    [Column(Name = "EndQty")]
    public int EndQty { get; set; }

    [Column(Name = "Price")]
    public decimal Price { get; set; }

    [Column(Name = "Currency")]
    public decimal Currency { get; set; }

    [Column(Name = "Unit")]
    public string Unit { get; set; } = "";

    [Column(Name = "WithTax")]
    public bool WithTax { get; set; }

    [Column(Name = "TaxRate")]
    public decimal TaxRate { get; set; }

    [Column(Name = "Remark")]
    public string? Remark { get; set; }

    [Column(Name = "IsDeleted")]
    public bool IsDeleted { get; set; }

    [Column(Name = "CreatorId")]
    public long CreatorId { get; set; }

    [Column(Name = "CreatorNic")]
    public string CreatorNic { get; set; } = "";

    [Column(Name = "CreateTime")]
    public DateTime CreateTime { get; set; }

    [Column(Name = "DeleterId")]
    public long? DeleterId { get; set; }

    [Column(Name = "DeleterNic")]
    public string? DeleterNic { get; set; }

    [Column(Name = "DeleteTime")]
    public DateTime? DeleteTime { get; set; }

    [Column(IsIgnore = true)]
    public long? UpdaterId { get; set; }

    [Column(IsIgnore = true)]
    public string? UpdaterNic { get; set; }

    [Column(IsIgnore = true)]
    public DateTime? UpdateTime { get; set; }

}
