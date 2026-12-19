using System.Text.Json;

namespace LinkWin.Dtos.Bzss.Order;

public record SeaSearch(int? Status, string? Scope, int? Code, string? Numbers,
    long? CustomerId, long? CustomsPortId, long? ServTypeId, long? ServNameId,
    DateTime? Start, DateTime? End, int Page = 1, int Size = 20);

public record SeaCommand(Guid RequestId, string Action, long OrderId, string? RowVer,
    long? ContainerId, string? ContainerVersion, long? ItemId, Dictionary<string, JsonElement> Values,
    SeaTarget[]? AdditionalTargets = null);

public record SeaTarget(long ContainerId, string RowVer);

// Positive keys identify existing rows. Negative keys live only in this edit session.
public record SeaLine(long Key, long? BoxKey, string? RowVer, Dictionary<string, JsonElement> Values);
public record SeaEditor(Guid RequestId, long OrderId, string? RowVer, Dictionary<string, JsonElement> Values,
    Dictionary<string, JsonElement>? Bill, Dictionary<string, JsonElement>? Invoice,
    SeaLine[] Boxes, SeaLine[] Goods, SeaTarget[] RemovedBoxes, long[] RemovedGoods);
