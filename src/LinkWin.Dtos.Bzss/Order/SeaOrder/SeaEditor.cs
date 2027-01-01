using System.Text.Json;

namespace LinkWin.Dtos.Bzss.Order;

public record SeaEditor(Guid RequestId, int OrderId, string? RowVer, Dictionary<string, JsonElement> Values,
    Dictionary<string, JsonElement>? Bill, Dictionary<string, JsonElement>? Invoice,
    SeaLine[] Boxes, SeaLine[] Goods, SeaTarget[] RemovedBoxes, int[] RemovedGoods);
