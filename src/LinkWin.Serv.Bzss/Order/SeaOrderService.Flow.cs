using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Order;
using LinkWin.Repo.Bzss.Order;
using static LinkWin.Repo.Bzss.Order.SeaTables;

namespace LinkWin.Serv.Bzss.Order;

public sealed partial class SeaOrderService
{
    // ParentId references the definition key. Both branch targets are values within the current level.
    sealed class Flow(List<Row> rows)
    {
        public Row Pending() => Find(2, 10);

        public Row Find(long level, long value)
        {
            var row = rows.FirstOrDefault(x => x.Number("StatusLevel") == level && x.Number("Statusi") == value
                && (level == 1 || x.Number("ParentId") > 0));
            Require(value is > 0 and <= 255 && row?.Number("IsActived") == 1 && row.Number("Applicable") == 1,
                $"状态 {level}/{value} 未配置、已停用、不适用或超出订单字段范围");
            return row!;
        }

        public long Parent(Row child)
        {
            var parent = rows.SingleOrDefault(x => x.Number("Id") == child.Number("ParentId") && x.Number("StatusLevel") == 1);
            Require(parent != null && Find(1, parent.Number("Statusi")) == parent, "上级状态无效");
            return parent!.Number("Statusi");
        }

        public Row Next(Row current, bool yes)
        {
            var value = current.Number(yes ? "NxStatusiY" : "NxStatusiN");
            Require(current.Number("IsFinished") == 0 && value > 0 && value != current.Number("Statusi"), "当前分支未配置下一状态");
            var target = Find(2, value);
            var from = Parent(current);
            var to = Parent(target);
            if (from != to)
            {
                var branch = Find(1, from).Number(yes ? "NxStatusiY" : "NxStatusiN");
                // 查验中 N 可独立进入已取消，一级执行中没有 N 分支。
                Require(branch == to || (!yes && branch == 0), "一、二级下一状态配置不一致");
            }
            return target;
        }

        // A faster container can already be several Y steps ahead. Never infer progress by numeric ordering.
        public Row Common(Row header, List<Row> boxes)
        {
            var values = boxes.Select(b => b.Number("Statusi")).ToHashSet();
            if (values.Count == 1) return Find(2, values.Single());
            var seen = new HashSet<long>();
            var cursor = header;
            Row? earliest = null;
            while (seen.Add(cursor.Number("Statusi")))
            {
                if (values.Remove(cursor.Number("Statusi"))) earliest ??= cursor;
                if (values.Count == 0) return earliest!;
                if (cursor.Number("NxStatusiY") == 0) break;
                cursor = Next(cursor, true);
            }
            return header;
        }
    }

    async Task StartFlow(Row data)
    {
        var rows = await db.ReadFlowAsync(data.Number("ServKindId"), data.Number("ServTypeId"), data.Number("ServNameId"));
        if (rows.Count > 0 && rows.All(r => r.Number("ParentId") == 0 && r.Number("StatusLevel") == 2))
        {
            // Legacy catalog containing only unparented tasks.
            data["Statusi"] = 10;
            data["Status1"] = 0;
            return;
        }
        var flow = new Flow(rows);
        var start = flow.Pending();
        data["Statusi"] = flow.Parent(start);
        data["Status1"] = start.Number("Statusi");
    }

    // 退回资料是撤回到提交前的整单状态。待审核的 N 分支仍用于取消委托。
    async Task ReturnToPending(Row order, Row changes)
    {
        var flow = new Flow(await db.ReadFlowAsync(order.Number("ServKindId"),
            order.Number("ServTypeId"), order.Number("ServNameId")));
        var pending = flow.Pending();
        var review = flow.Next(pending, true);
        var parent = flow.Parent(pending);
        Require(parent == 1 && pending.Number("ObjectType") == 1 && review.Number("ObjectType") == 1
            && review.Number("IsFinished") == 0 && flow.Parent(review) == order.Number("Statusi")
            && review.Number("Statusi") == order.Number("Status1"), "请核对待确认和待审核的状态配置");
        changes["Statusi"] = parent;
        changes["Status1"] = pending.Number("Statusi");
    }

    async Task Advance(SeaCommand cmd, Row order, List<Row> boxes, Row? box, Row changes, bool yes)
    {
        var flow = new Flow(await db.ReadFlowAsync(order.Number("ServKindId"),
            changes.GetValueOrDefault("ServTypeId") == null ? order.Number("ServTypeId") : changes.Number("ServTypeId"),
            changes.GetValueOrDefault("ServNameId") == null ? order.Number("ServNameId") : changes.Number("ServNameId")));
        var header = flow.Find(2, order.Number("Status1"));
        Require(flow.Parent(header) == order.Number("Statusi"), "当前订单与上级状态不匹配");
        var byBox = header.Number("ObjectType") == 2;
        Require(byBox == (box != null), "请按状态指定的操作对象提交");
        var current = box == null ? header : flow.Find(2, box.Number("Statusi"));
        Require(current.Number("ObjectType") == header.Number("ObjectType"), "货柜状态与订单不匹配");
        var target = flow.Next(current, yes);
        if (cmd.Action == "cancel") Require(current.Number("CanCancel") == 1 && target.Text("Statuss") == "Canceled");
        async Task SetBox(Row item, string action)
        {
            var update = new Row { ["Statusi"] = target.Number("Statusi") };
            if (target.Number("IsFinished") == 1)
            {
                update["ClosedAt"] = DateTime.UtcNow;
                update["CloseReason"] = target.Text("Statuss");
            }
            var cid = item.Number("Id");
            await db.Update(Box, cmd.OrderId, cid, update);
            await TrackChange(cmd, cmd.OrderId, cid, action, item, update, "Statusi");
            item["Statusi"] = update["Statusi"];
        }
        if (box != null)
        {
            await SetBox(box, cmd.Action);
            target = flow.Common(header, boxes);
            if (target == header) return;
        }
        else if (target.Number("ObjectType") == 2)
        {
            Require(boxes.Count > 0 && boxes.All(b => b.Number("Statusi") == 0), "请核对待启动的货柜清单");
            foreach (var item in boxes) await SetBox(item, "activate");
        }
        changes["Statusi"] = flow.Parent(target);
        changes["Status1"] = target.Number("Statusi");
        if (target.Number("IsFinished") == 1) changes["ClosedAt"] = DateTime.UtcNow;
    }
}
