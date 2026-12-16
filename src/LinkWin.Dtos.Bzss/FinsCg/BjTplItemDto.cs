namespace LinkWin.Dtos.Bzss.FinsCg;

public class BjTplItemDto
{
    public long Id { get; set; }
    public long CgBjTplId { get; set; }
    public long ServTypeId { get; set; }
    public long ServNameId { get; set; }
    public long FeeItemId { get; set; }
    public bool IsPayOn { get; set; }
    public int BegQty { get; set; }
    public int EndQty { get; set; }
    public decimal Price { get; set; }
    public decimal Currency { get; set; }
    public string Unit { get; set; } = "";
    public bool WithTax { get; set; }
    public decimal TaxRate { get; set; }
    public string? Remark { get; set; }
    public bool IsDeleted { get; set; }
    public long CreatorId { get; set; }
    public string CreatorNic { get; set; } = "";
    public DateTime CreateTime { get; set; }
    public long? DeleterId { get; set; }
    public string? DeleterNic { get; set; }
    public DateTime? DeleteTime { get; set; }
}
