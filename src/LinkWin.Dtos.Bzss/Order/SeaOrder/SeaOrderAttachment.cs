using System.Text.Json;

namespace LinkWin.Dtos.Bzss.Order;

public record SeaOrderAttachment(Guid RequestId, long OrderId, string RowVer, long AttachmentId,
    [property: System.Text.Json.Serialization.JsonRequired] long? FormFileId);
