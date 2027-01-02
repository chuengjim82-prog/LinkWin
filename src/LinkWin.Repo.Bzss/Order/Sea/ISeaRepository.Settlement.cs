namespace LinkWin.Repo.Bzss.Order;

public partial interface ISeaRepository
{
    Task<List<Row>> SettlementAccess(string module);
    Task<List<Row>> SettlementList(string side, string keyword, int status, int skip, int take);
    Task<List<Row>> SettlementHistory(string side, int id);
    Task<Dictionary<string, List<Row>>> SettlementSources(string side, int id, CancellationToken ct);
    Task<List<Row>> SettlementQuotes(string side, int order);
    Task<List<Row>> SettlementRules(string side, int order);
    Task<List<Row>> SettlementSuppliers();
    Task<List<Row>> SettlementProfit(int id);
}
