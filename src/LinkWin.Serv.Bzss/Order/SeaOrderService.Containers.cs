using static LinkWin.Repo.Bzss.Order.SeaTables;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Order;
using LinkWin.Repo.Bzss.Order;

namespace LinkWin.Serv.Bzss.Order;

public sealed partial class SeaOrderService
{
    async Task Split(SeaCommand cmd, List<Row> boxes, List<Row> targets, Row bill, Row order)
    {
        var id = cmd.OrderId;
        var now = DateTime.UtcNow;
        Require(boxes.All(x => x.Number("Status2i") == 0) && bill.Count > 0 && cmd.Values.GetValueOrDefault("Manifest").ToString() == "True", "请确认完整柜清单");
        await db.Update(Bill, id, bill.Number("Id"), new() { ["SplitAt"] = now });
        order["Status2i"] = 50;
        foreach (var other in boxes.Except(targets))
        {
            var next = new Row { ["Status2i"] = 10, ["Status2Id"] = null };
            await db.Update(Box, id, other.Number("Id"), next);
            await TrackChange(cmd, id, other.Number("Id"), "activate", other, next, "Status2i");
        }
    }

    async Task OperateBox(SeaCommand cmd, Row box, List<Row> boxes, Row bill, bool delivery, long stage, Row order)
    {
        var id = cmd.OrderId;
        var cid = box.Number("Id");
        var state = box.Number("Status2i");
        var through = bill.Number("ClearanceMode") == 3;
        var now = DateTime.UtcNow;
        if (stage == 50) Require(state != 0 && bill.GetValueOrDefault("SplitAt") != null);
        var pending = state is 0 or 10;
        var data = new Row();
        void Close(string reason, int end = 100)
        {
            data["Status2i"] = end; data["ClosedAt"] = now; data["CloseReason"] = reason;
        }
        switch (cmd.Action)
        {
            case "inspect":
                Require(!through && (pending || state == 20));
                data = Fields(cmd, "InspectionNo* InspectionTime* InspectionRemark");
                data["NeedInspection"] = true; data["Status2i"] = 20; break;
            case "hold":
                Require(state == 20);
                data = Fields(cmd, "HoldTime* HoldReason* GuaranteeNo");
                data["InspectionResult"] = data["GuaranteeNo"] == null ? 2 : 3; data["Status2i"] = 25; break;
            case "guarantee":
                Require(state == 25); data = Fields(cmd, "GuaranteeNo*"); data["InspectionResult"] = 3; break;
            case "portReturn":
                Require(state == 25);
                data = Fields(cmd, "ReturnedPortTime* Resolution*");
                Close("退港：" + data.Text("Resolution"), 95); break;
            case "release":
            case "resolve":
                var resolved = cmd.Action == "resolve";
                Require(!through && (resolved ? state == 25 : pending || state == 20));
                data = Fields(cmd, resolved ? "ReleasedAt* Resolution*" : "ReleasedAt* InspectionRemark");
                if (resolved) data["ResolvedTime"] = data["ReleasedAt"];
                data["NeedInspection"] = !pending;
                if (state == 20) data["InspectionResult"] = 1;
                data["Status2i"] = 30; break;
            case "instruct":
                Require(state == 30);
                data = Fields(cmd, delivery ? "InstructedAt* DeliveryAddress* ReceiverName ReceiverPhone LastReturnDay" : "InstructedAt* PickupMode*");
                if (delivery) data["PickupMode"] = 2;
                Require(data.Number("PickupMode") is 1 or 2);
                data["Status2i"] = 40; break;
            case "self":
                Require(!delivery && state == 40 && box.Number("PickupMode") == 1);
                Close("已确认客户自提"); break;
            case "book":
                Require((state == 40 || state == 50 && box["PickedUpAt"] == null) && box.Number("PickupMode") == 2);
                data = Fields(cmd, "PickupAppointmentAt* PickupBookingNo* PickupSupplierId PickupPlate PickupDriver PickupPhone");
                if (delivery) data["Status2i"] = 50; else Close("我方预约完成");
                break;
            case "pickup":
                Require(state == 50 && box["PickedUpAt"] == null); data = Fields(cmd, "PickedUpAt*"); break;
            case "store":
                Require(state == 50 && box["PickedUpAt"] != null);
                data = Fields(cmd, "YardId* StorageInTime* StorageRemark");
                Require((DateTime)data["StorageInTime"]! >= (DateTime)box["PickedUpAt"]!, "入场不能早于提柜");
                data["Status2i"] = 55; break;
            case "dispatch":
            case "changeTruck":
                var start = cmd.Action == "dispatch";
                Require(delivery && (start ? state is 50 or 55 && box["PickedUpAt"] != null : state == 60 && box["DeliveryArrivedAt"] == null));
                data = Fields(cmd, "DeliverySupplierId DeliveryBookingNo DeliveryAppointmentAt DeliveryPlate* DeliveryDriver* DeliveryPhone DeliveryAddress*" +
                    (start ? " DeliveryStartTime*" : "") + (state == 55 ? " StorageOutTime*" : ""));
                if (start)
                {
                    var depart = (DateTime)data["DeliveryStartTime"]!;
                    Require(depart >= (DateTime)box["PickedUpAt"]!, "发车不能早于提柜");
                    if (state == 55) Require((DateTime)data["StorageOutTime"]! >= (DateTime)box["StorageInTime"]! &&
                        (DateTime)data["StorageOutTime"]! <= depart, "出场时间须介于入场与发车之间");
                }
                data["Status2i"] = 60; break;
            case "arrive":
                Require(state == 60 && box["DeliveryArrivedAt"] == null);
                data = Fields(cmd, "DeliveryArrivedAt*");
                Require((DateTime)data["DeliveryArrivedAt"]! >= (DateTime)box["DeliveryStartTime"]!, "到达不能早于发车"); break;
            case "sign":
                Require(delivery && (state == 60 || through && pending));
                data = Fields(cmd, "SignedTime* SignedBy* SignedRemark NeedReturn* LastReturnDay");
                Require(through || (DateTime)data["SignedTime"]! >= (DateTime)(box["DeliveryArrivedAt"] ?? box["DeliveryStartTime"]!), "签收时间过早");
                await Proof(id, cid, "签收凭证");
                data["SignedUserId"] = user.UserId; data["SignedUserNic"] = user.UserNic;
                if (data.Number("NeedReturn") == 1) data["Status2i"] = 80; else Close("已签收，无需还柜");
                break;
            case "returnBook":
                Require(state == 80); data = Fields(cmd, "ReturnAppointmentAt* ReturnSupplierId ReturnBookingNo ReturnPlate ReturnDriver ReturnPhone"); break;
            case "return":
                Require(state == 80);
                data = Fields(cmd, "ReturnYardId* ReturnedTime* ReturnedRemark");
                Require((DateTime)data["ReturnedTime"]! >= (DateTime)box["SignedTime"]!, "还柜不能早于签收");
                await Proof(id, cid, "还柜凭证"); Close("已还柜"); break;
            default: throw new BusinessException("未知货柜操作");
        }
        if (data.ContainsKey("Status2i")) data["Status2Id"] = null;
        await db.Update(Box, id, cid, data);
        await TrackChange(cmd, id, cid, cmd.Action, box, data, "Status2i");
        if (data.ContainsKey("ClosedAt") && boxes.All(x => x.Number("Id") == cid || x["ClosedAt"] != null))
        {
            order["Status1i"] = 90; order["Status2i"] = 90; order["ClosedAt"] = now;
        }
    }
}
