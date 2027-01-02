namespace LinkWin.Dtos.Bzss.FinsXs;

public class BjTplItemDto
{
    public int Id { get; set; }
    public int XsBjTplId { get; set; }
    public int FeeItemId { get; set; }
    public int RecMethod { get; set; } = 2;
    public int PriceMode { get; set; } = 2;
    public List<BjItem3QtyDto> Tiers { get; set; } = [];
    public List<BjItem4DlvDto> Routes { get; set; } = [];
    public decimal Price { get; set; }
    public string Currency { get; set; } = "";
    public string Unit { get; set; } = "";
    public bool WithTax { get; set; }
    public decimal TaxRate { get; set; }
    public string? Remark { get; set; }
    public bool IsDeleted { get; set; }
    public int CreatorId { get; set; }
    public string CreatorNic { get; set; } = "";
    public DateTime CreateTime { get; set; }
    public int? DeleterId { get; set; }
    public string? DeleterNic { get; set; }
    public DateTime? DeleteTime { get; set; }
}
