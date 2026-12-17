using System.Text.Json;

namespace LinkWin.Dtos.Bzss.Order;

public record SeaSearch(int? Status, string? Scope, int? Code, string? Numbers,
    long? CustomerId, long? CustomsPortId, long? ServTypeId, long? ServNameId,
    DateTime? Start, DateTime? End, int Page = 1, int Size = 20);

public record SeaCommand(Guid RequestId, string Action, long OrderId, string? RowVer,
    long? ContainerId, string? ContainerVersion, long? ItemId, Dictionary<string, JsonElement> Values,
    SeaTarget[]? AdditionalTargets = null);

public record SeaTarget(long ContainerId, string RowVer);
