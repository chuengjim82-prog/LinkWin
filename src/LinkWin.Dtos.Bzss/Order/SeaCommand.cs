using System.Text.Json;

namespace LinkWin.Dtos.Bzss.Order;

public record SeaCommand(Guid RequestId, string Action, long OrderId, string? RowVer,
    long? ContainerId, string? ContainerVersion, long? ItemId, Dictionary<string, JsonElement> Values,
    SeaTarget[]? AdditionalTargets = null);

public record SeaOrderAttachment(Guid RequestId, long OrderId, string RowVer, long AttachmentId,
    [property: System.Text.Json.Serialization.JsonRequired] long? FormFileId);
