namespace LinkWin.Dtos.Bzss.FinsCg;

public class BjTplItemUpdateDto
{
    public int CgBjTplId { get; set; }
    public int FeeItemId { get; set; }
    public int RecMethod { get; set; } = 2;
    public int PriceMode { get; set; } = 2;
    public List<BjPriceTierDto> Tiers { get; set; } = [];
    public decimal Price { get; set; }
    public string Currency { get; set; } = "";
    public string Unit { get; set; } = "";
    public bool WithTax { get; set; }
    public decimal TaxRate { get; set; }
    public string? Remark { get; set; }
}
