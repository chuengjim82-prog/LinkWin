namespace LinkWin.Dtos.Bzss.Finis;

public sealed record SettlementRequest(string Action, int OrderId = 0, int Revision = 0,
    int Page = 1, int Size = 20, int Status = 0, string Keyword = "", string Reason = "",
    int Id = 0, string Basis = "", int? SupplierId = null, string Version = "", SettlementInput? Input = null);
