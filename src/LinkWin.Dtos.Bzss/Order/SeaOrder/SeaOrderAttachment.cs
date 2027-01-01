using System.Text.Json;

namespace LinkWin.Dtos.Bzss.Order;

public record SeaOrderAttachment(Guid RequestId, int OrderId, string RowVer, int AttachmentId,
    [property: System.Text.Json.Serialization.JsonRequired] int? FormFileId);
