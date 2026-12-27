namespace LinkWin.Dtos.Bzss.Order;

public record SeaSearch(int? Status, string? Scope, int? Code, string? Numbers,
    int? CustomerId, int? CustomsPortId, int? ServTypeId, int? ServNameId,
    DateTime? Start, DateTime? End, int Page = 1, int Size = 20, string? ContainerNumbers = null);
