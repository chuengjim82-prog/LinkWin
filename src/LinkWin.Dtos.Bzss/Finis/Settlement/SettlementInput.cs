namespace LinkWin.Dtos.Bzss.Finis;

public sealed class SettlementInput
{
    public Dictionary<int, int> Quotes { get; init; } = [];
    public Dictionary<string, int> Routes { get; init; } = [];
    public Dictionary<string, Adjustment> Changes { get; init; } = [];
    public List<Extra> Extras { get; init; } = [];
    public sealed record Adjustment(decimal Amount, string Reason);
    public sealed record Extra(int FeeId, int PartyId, string Currency, decimal Amount, string Reason);
}
