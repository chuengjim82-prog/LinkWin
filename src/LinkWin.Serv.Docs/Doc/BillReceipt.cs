using System.Text.Json;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Docs.Doc;

namespace LinkWin.Serv.Docs.Doc;

// 仅接受选中的字段名。所有采用值从业务服务回读，禁止客户端直接覆盖识别快照。
public static class BillReceipt
{
    private const string Bill = "WaybillNo BookingNo Vessel VoyageNo OriginPortName DestPortName ETD ETA ShipperName ShipperAddress ConsigneeName Packages GrossWeight Volume CarrierId ConsigneeId CustomsPortId";
    private const string Container = "ContainerNo SizeType SealNo Packages GrossWeight Volume";

    public static string Capture(ApplyRecognition input, JsonElement data, string type = "BL")
    {
        var version = data.GetProperty("header").GetProperty("RowVer").GetString();
        if (string.IsNullOrWhiteSpace(input.PreviousVersion) || version == input.PreviousVersion ||
            string.IsNullOrEmpty(version)) throw new BusinessException("订单版本未更新", ApiCodes.Conflict);
        if (type == "Invoice")
        {
            if (input.Bill.Length != 0 || input.Containers.Length != 0)
                throw new BusinessException("发票回执不能包含提单或货柜");
            var invoice = Select(data.GetProperty("invoice"), input.Invoice ?? [],
                "InvoiceNo InvoiceDate Exporter BussType TransType DealDetails Currency TtlAmount");
            if (invoice.Count == 0) throw new BusinessException("未找到已保存的发票字段");
            return JsonSerializer.Serialize(new { Invoice = invoice, OrderVersion = version });
        }
        if (type != "BL" || input.Invoice is { Length: > 0 }) throw new BusinessException("回执单据类型不匹配");
        var bill = Select(data.GetProperty("bill"), input.Bill, Bill);
        var boxes = new List<Dictionary<string, JsonElement>>();
        var wanted = new Dictionary<string, string[]>();
        foreach (var item in input.Containers)
        {
            if (item == null || item.Fields == null || string.IsNullOrWhiteSpace(item.Number) ||
                !wanted.TryAdd(Normalize(item.Number), item.Fields))
                throw new BusinessException("采用的货柜号为空或重复");
        }
        foreach (var box in data.GetProperty("boxes").EnumerateArray())
        {
            var no = Normalize(box.GetProperty("ContainerNo").GetString());
            if (!wanted.Remove(no, out var fields)) continue;
            var values = Select(box, fields, Container);
            if (values.Count == 0) continue;
            values["ContainerNo"] = box.GetProperty("ContainerNo");
            boxes.Add(values);
        }
        if (bill.Count + boxes.Count == 0) throw new BusinessException("未找到已保存的采用字段");
        return JsonSerializer.Serialize(new { Bill = bill, Containers = boxes, OrderVersion = version });
    }

    private static string Normalize(string? number) =>
        string.Concat((number ?? "").Where(c => !char.IsWhiteSpace(c))).ToUpperInvariant();

    private static Dictionary<string, JsonElement> Select(JsonElement row, string[] fields, string allowed)
    {
        var result = new Dictionary<string, JsonElement>();
        if (row.ValueKind != JsonValueKind.Object) return result;
        foreach (var key in allowed.Split(' ').Intersect(fields))
            if (row.TryGetProperty(key, out var value) && value.ValueKind != JsonValueKind.Null)
                result[key] = value;
        return result;
    }
}
