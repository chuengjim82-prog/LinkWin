using System.Text.Json;

namespace LinkWin.Dtos.Bzss.Order;

public record SeaEditor(Guid RequestId, long OrderId, string? RowVer, Dictionary<string, JsonElement> Values,
    Dictionary<string, JsonElement>? Bill, Dictionary<string, JsonElement>? Invoice,
    SeaLine[] Boxes, SeaLine[] Goods, SeaTarget[] RemovedBoxes, long[] RemovedGoods);
