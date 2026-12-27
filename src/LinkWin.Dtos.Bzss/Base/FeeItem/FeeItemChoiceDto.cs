namespace LinkWin.Dtos.Bzss.Base;

public class FeeItemChoiceDto
{
    public int Id { get; set; }
    public bool IsActived { get; set; }
    public bool IsSale { get; set; }
    public bool IsBuy { get; set; }
    public string DisplayName { get; set; } = "";
    public IReadOnlyDictionary<string, string> Names { get; set; } = new Dictionary<string, string>();
    public string FeeUnitDisplayName { get; set; } = "";
    public IReadOnlyDictionary<string, string> FeeUnitNames { get; set; } = new Dictionary<string, string>();
}
