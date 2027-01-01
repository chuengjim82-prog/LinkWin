using System.Text.Json;

namespace LinkWin.Dtos.Bzss.Order;

public record SeaCommand(Guid RequestId, string Action, int OrderId, string? RowVer,
    int? ContainerId, string? ContainerVersion, int? ItemId, Dictionary<string, JsonElement> Values,
    SeaTarget[]? AdditionalTargets = null);
