using LinkWin.Dtos.Bzss.Order;
using LinkWin.Repo.Bzss.Order;
using static LinkWin.Repo.Bzss.Order.SeaTables;

namespace LinkWin.Serv.Bzss.Order;

public sealed partial class SeaOrderService
{
    async Task Rollback(SeaCommand cmd, Row order, List<Row> boxes, Row bill)
    {
        const string mismatch = "操作轨迹与当前状态不一致，无法退回";
        var id = cmd.OrderId;
        Require(order.Number("Status1i") is 2 or 3 or 4, "当前状态不允许退回");
        var flow = new Flow(await db.ReadFlowAsync(order.Number("ServKindId"),
            order.Number("ServTypeId"), order.Number("ServNameId")));
        Require(flow.Current(order, header: true).Number("IsFinished") == 0, "已结束的订单不能退回");
        var events = await db.LastTransitionAsync(id);
        Require(events.Count > 0 && Guid.TryParse(events[0].Text("RequestId"), out _), "没有可退回的状态轨迹");
        var headers = events.Where(e => e.Number("ContainerId") == 0).ToList();
        var items = events.Where(e => e.Number("ContainerId") > 0).ToList();
        var declaration = events[0].Text("EventCode") == "declare";
        Require(headers.Count <= 1 && (declaration
            ? headers.Count == 1 && items.Count == boxes.Count && items.All(e => e.Text("EventCode") == "activate")
            : items.Count <= 1 && events.All(e => e.Text("EventCode") == events[0].Text("EventCode"))), mismatch);

        Row Previous(Row current, Row e)
        {
            Require(current.Number("Status2i") == e.Number("ToStatus")
                && current.Number("Status2Id") == e.Number("NextId"), mismatch);
            var previous = flow.Find(2, e.Number("FromStatus"));
            Require(previous.Number("Id") == e.Number("PrevId"), mismatch);
            return previous;
        }

        var changes = new Row();
        if (headers.Count == 1) flow.SetHeader(changes, Previous(order, headers[0]));
        foreach (var e in items)
        {
            var cid = e.Number("ContainerId");
            var box = boxes.SingleOrDefault(b => b.Number("Id") == cid);
            Require(box != null && flow.Current(box).Number("Id") == e.Number("NextId"), mismatch);
            var update = new Row();
            if (declaration)
            {
                Require(e.Number("FromStatus") == 0 && e.Number("PrevId") == 0
                    && e.Number("ToStatus") == order.Number("Status2i"), mismatch);
                update["Status2i"] = 0;
                update["Status2Id"] = null;
            }
            else Flow.SetStage(update, Previous(box!, e));
            update["ClosedAt"] = null;
            update["CloseReason"] = null;
            await db.Update(Box, id, cid, update);
            await TrackChange(cmd, id, cid, cmd.Action, box!, update, "Status2i");
        }

        if (changes.Number("Status2i") == 30 || order.Number("Status2i") == 30)
        {
            Require(bill.Number("Id") > 0, mismatch);
            var pause = new Row
            {
                ["MasarLease"] = null, ["MasarLeaseUntil"] = null
            };
            if (changes.Number("Status2i") == 30)
            {
                pause["MasarNextAt"] = null;
                pause["MasarPaused"] = true;
                pause["MasarCheckedNo"] = bill.Text("WaybillNo");
            }
            await db.Update(Bill, id, bill.Number("Id"), pause);
        }
        // 单柜操作未改变汇总状态时也刷新整单版本，并记录被撤销的原请求。
        await db.Update(Header, id, id, changes);
        changes["UndoRequestId"] = events[0].Text("RequestId");
        await TrackChange(cmd, id, null, cmd.Action, order, changes, "Status2i");
    }
}
