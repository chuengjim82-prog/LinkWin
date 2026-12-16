namespace LinkWin.Dtos.Bzss.FinsCg;

public class BjTplItemCreateDto
{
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
}
