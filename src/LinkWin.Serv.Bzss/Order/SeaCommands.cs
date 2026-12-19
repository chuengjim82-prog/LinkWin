using System.Globalization;
using Microsoft.Extensions.Configuration;
using System.Text.Json;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Order;
using LinkWin.Repo.Bzss.Order;

namespace LinkWin.Serv.Bzss.Order;

public sealed partial class SeaOrderService
{
    static void Require(bool condition, string message = "当前状态不允许此操作")
    {
        if (!condition) throw new BusinessException(message);
    }

    const string HeaderFields = "CustomerId* ServTypeId* ServNameId* OrderDate* CsRefNo Remark";
    const string BillFields = "WaybillNo* BookingNo CarrierId Vessel VoyageNo OriginPortId DestPortId CustomsPortId ETD ETA ArrivedAt DischargedAt ManifestConfirmedAt ShipperName ShipperAddress ConsigneeId ConsigneeName ConsigneeAddress VatNo Packages GrossWeight Volume Remark";
    const string InvoiceFields = "InvoiceNo* InvoiceDate Exporter BussType TransType DealDetails Currency* TtlAmount IsPaymentVoucher Remark";
    const string GoodsFields = "LineNo GoodsName* GoodsSpec HsCode CountryName SaberNo Unit Quantity Price Amount Currency* NWeight GWeight Measurement Remark";
    const string BoxFields = "ContainerNo* SizeType SealNo Packages GrossWeight Volume DeliveryAddress ReceiverName ReceiverPhone Remark";
    // Keep the write allowlist separate for each operation. A star marks mandatory input.
    static Row Fields(SeaCommand command, string spec)
    {
        var data = new Row();
        foreach (var field in spec.Split(' ', StringSplitOptions.RemoveEmptyEntries))
        {
            var key = field.TrimEnd('*');
            var raw = command.Values.GetValueOrDefault(key);
            var value = raw.ValueKind is JsonValueKind.Undefined or JsonValueKind.Null ? "" : raw.ToString().Trim();
            if (value == "")
            {
                Require(!field.EndsWith('*'), "缺少必填项 " + key);
                data[key] = null;
            }
            else if (key is "CarrierId" or "OriginPortId" or "DestPortId" or "CustomsPortId" or "YardId" or "ReturnYardId")
            {
                Require(int.TryParse(value, out var referenceId) && referenceId > 0, key + " 必须为 1 至 2147483647 的整数");
                data[key] = referenceId;
            }
            else if (key.EndsWith("Id") || key is "LineNo" or "Packages" or "Direction" or "PickupMode" or "ClearanceMode")
            {
                Require(long.TryParse(value, out var id) && id > 0, "编号或数量无效 " + key);
                data[key] = id;
            }
            else if (key.EndsWith("At") || key.EndsWith("Time") || key.EndsWith("Date") || key is "LastReturnDay" or "ETD" or "ETA")
            {
                Require(DateTime.TryParse(value, CultureInfo.InvariantCulture, DateTimeStyles.None, out var at), "日期时间无效 " + key);
                data[key] = at;
            }
            else if (key is "NeedReturn" or "IsPaymentVoucher")
            {
                Require(bool.TryParse(value, out var flag), "请选择是或否"); data[key] = flag;
            }
            else if (key is "Volume" or "GrossWeight" or "Quantity" or "Price" or "Amount" or "TaxRate" or "UnitPrice" or "TtlAmount" or "NWeight" or "GWeight" or "Measurement")
            {
                Require(decimal.TryParse(value, NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out var amount), "数值无效 " + key);
                data[key] = amount;
            }
            else if (key == "Currency")
            {
                Require(value.Length == 3 && value.All(char.IsAsciiLetter), "币种须为三位字母代码"); data[key] = value.ToUpperInvariant();
            }
            else data[key] = value;
        }
        return data;
    }

    async Task TrackChange(SeaCommand cmd, long id, long? box, string action, Row before, Row after, string state)
    {
        var old = new Row();
        foreach (var key in after.Keys) old[key] = before.GetValueOrDefault(key);
        await db.Insert(Track, new Row
        {
            ["OrderId"] = id,
            ["ContainerId"] = box,
            ["EventCode"] = action,
            ["OperatorId"] = user.UserId,
            ["LegType"] = box == null ? null : action switch
            {
                "book" or "pickup" => 1,
                "dispatch" or "changeTruck" or "arrive" or "sign" => 2,
                "returnBook" or "return" => 3,
                _ => (int?)null
            },
            ["RequestId"] = cmd.RequestId.ToString(),
            ["Source"] = "BZSS",
            ["OccurredAt"] = DateTime.UtcNow,
            ["FromStatus"] = before.GetValueOrDefault(state),
            ["ToStatus"] = after.GetValueOrDefault(state, before.GetValueOrDefault(state)),
            ["BeforeJson"] = JsonSerializer.Serialize(old),
            ["AfterJson"] = JsonSerializer.Serialize(after),
            ["Remark"] = cmd.Values.GetValueOrDefault("Reason").ToString()
        });
    }

    async Task<Row> Product(Row values)
    {
        var product = values.Number("ServNameId");
        var kind = await db.One($"""
            select k.Id,t.Code,c.SaleManId,c.MercherId from dbo.tb_Base_Serv1Kind k
            join dbo.tb_Base_Serv2Type t on t.ServKindId=k.Id and t.IsActived=1 and t.IsDeleted=0
            join dbo.tb_Base_Serv3Name p with(holdlock) on p.ServKindId=k.Id and p.IsSale=1 and p.IsActived=1 and p.IsDeleted=0
            join dbo.tb_Base_Customer c on c.Id=@customer and c.IsDeleted=0 and c.IsActived=1
            where k.Id in ({Kind}) and p.Id=@product and t.Id=@type
            """, new { product, type = values.Number("ServTypeId"), customer = values.Number("CustomerId") });
        var parts = await db.Query(PartsSql, new { product });
        Require(kind.Text("Code") is "JZX" or "XZC" && parts.Any(x => x.Text("Code") == "HYCG") &&
            parts.All(x => x.Text("Code") is "HYCG" or "HYPS" && x.Number("ServKindId") == kind.Number("Id") &&
            x.Number("IsActived") == 1 && x.Number("IsDeleted") == 0 && x["SortIndex"] != null)
            && parts.DistinctBy(x => x.Number("SortIndex")).Count() == parts.Count
            && parts.DistinctBy(x => x.Number("Id")).Count() == parts.Count, "请选择已配置清关或清关派送的海运产品，检查组成和排序");
        return kind;
    }

    async Task PrepareHeader(Row data)
    {
        var context = await Product(data);
        data["ServKindId"] = context.Number("Id");
        data["SalesId"] = context["SaleManId"];
        data["OperatorId"] = context["MercherId"];
    }

    public Task<long> Execute(SeaCommand cmd) => Execute(cmd, null);

    public Task<long> SaveEditor(SeaEditor input) => Execute(new SeaCommand(input.RequestId,
        input.OrderId == 0 ? "create" : "saveOrder", input.OrderId, input.RowVer, null, null, null, input.Values), input);

    Task<long> Execute(SeaCommand cmd, SeaEditor? editor) => db.RunTransactionAsync(async () =>
    {
        Require(cmd.RequestId != Guid.Empty, "缺少请求标识");
        Require(cmd.AdditionalTargets is not { Length: > 0 } || cmd.Action is "inspect" or "release", "该操作不支持批量处理");
        long id = cmd.OrderId;
        var action = cmd.Action;

        if (action == "create")
        {
            var data = Fields(cmd, HeaderFields);
            data["OrderNo"] = "HY" + cmd.RequestId.ToString("N").ToUpperInvariant();
            var found = await db.Query("select Id from dbo.tb_Order_BaseInfo with(updlock,holdlock) where OrderNo=@no and CreatorId=@uid", new { no = data["OrderNo"], uid = user.UserId });
            if (found.Count > 0) return found[0].Number("Id");
            await PrepareHeader(data);
            id = await db.Insert(Header, data);
            await TrackChange(cmd, id, null, action, new(), data, "Statusi");
            if (editor != null) await SaveDetails(editor, cmd, id, new(), new(), []);
            return id;
        }
        var order = await db.One($"""
            select {HeaderColumns},t.Code TypeCode from dbo.tb_Order_BaseInfo b with(updlock,holdlock)
            join dbo.tb_Base_Serv1Kind k on k.Id=b.ServKindId and k.Code='HY'
            join dbo.tb_Base_Serv2Type t on t.Id=b.ServTypeId where b.Id=@id and b.IsDeleted=0
            """, new { id });
        var prior = await db.Query("select EventCode,ContainerId from dbo.tb_Order_TrackingInfo where OrderId=@id and Source='BZSS' and RequestId=@request",
            new { id, request = cmd.RequestId.ToString() });
        if (prior.Count > 0)
        {
            Require(prior.Any(x => x.Text("EventCode") == action && (cmd.ContainerId == null || x.Number("ContainerId") == cmd.ContainerId)), "请求标识已使用");
            return id;
        }
        Require(order.Text("RowVer") == cmd.RowVer, "订单已更新，请重新打开详情");
        var status = order.Number("Statusi");
        var stage = order.Number("Status1");
        var editable = status is 0 or 40;
        var open = editable || (status == 30 && stage == 0);
        var bill = (await db.Query($"select {BillColumns},IsDeleted from dbo.tb_Order_Waybill where OrderId=@id and IsDeleted=0", new { id })).SingleOrDefault() ?? new();
        var boxes = await db.Query($"select {BoxColumns},IsDeleted from dbo.tb_OdrHy_Container with(updlock) where OrderId=@id and IsDeleted=0", new { id });
        var box = boxes.SingleOrDefault(x => x.Number("Id") == cmd.ContainerId);
        if (cmd.ContainerId != null) Require(box != null && box.Text("RowVer") == cmd.ContainerVersion, "货柜不属于本单或已更新");
        var invoice = (await db.Query($"select {InvoiceColumns},IsDeleted from dbo.tb_Order_Invoice where OrderId=@id and IsDeleted=0", new { id })).SingleOrDefault() ?? new();
        var changes = new Row();
        var reason = cmd.Values.GetValueOrDefault("Reason").ToString().Trim();
        var product = order.Number("ServNameId");
        var delivery = (await db.Query(PartsSql, new { product })).Any(x => x.Text("Code") == "HYPS");

        async Task<Row> GoodsItem() => cmd.ItemId == null ? new() : await db.One(
            $"select {GoodsColumns},IsDeleted from dbo.{Goods} where Id=@item and OrderId=@id and IsDeleted=0", new { id, item = cmd.ItemId });
        async Task WriteBill(Row data)
        {
            await db.Update(Bill, id, 0, data);
            await TrackChange(cmd, id, null, action + "Bill", bill, data, "Status1");
        }
        switch (action)
        {
            case "saveOrder" when editor != null:
                Require(open);
                if (editable)
                {
                    changes = Fields(cmd, HeaderFields);
                    await PrepareHeader(changes);
                }
                else
                {
                    Require(cmd.Values.Count == 0, "已确认订单不可修改委托信息");
                    await TrackChange(cmd, id, null, action, order, new(), "Statusi");
                }
                await SaveDetails(editor, cmd, id, bill, invoice, boxes);
                break;
            case "edit":
                Require(editable);
                changes = Fields(cmd, HeaderFields);
                await PrepareHeader(changes);
                break;
            case "submit":
                Require(editable);
                await Product(order);
                changes["Statusi"] = 10; break;
            case "confirm": Require(status == 10); changes["Statusi"] = 20; break;
            case "approve": Require(status == 20 && await CanApprove(), "无审批权限或状态已改变"); changes["Statusi"] = 30; break;
            case "reject":
                Require((status == 10 || status == 20 && await CanApprove()) && reason != "", "请检查退回权限并填写原因");
                changes["Statusi"] = 40; break;
            case "cancel": Require(editable && reason != "", "请填写取消原因"); changes["Statusi"] = 99; break;
            case "bill":
                {
                    Require(open);
                    var data = Fields(cmd, BillFields);
                    await SaveRow(cmd, id, Bill, bill, data); break;
                }
            case "invoice":
                {
                    Require(open);
                    var data = Fields(cmd, InvoiceFields);
                    Require((await db.Query("select top 1 Id from dbo.tb_OdrHy_GoodsInfo where OrderId=@id and IsDeleted=0 and Currency<>@currency", new { id, currency = data["Currency"] })).Count == 0, "商品币种与发票不一致");
                    await SaveRow(cmd, id, Invoice, invoice, data);
                    await LinkInvoice(id, data.Number("Id"));
                    break;
                }
            case "box":
            case "removeBox":
                {
                    Require(open || action == "box" && status == 30 && stage is 30 or 40 && box == null);
                    var data = action == "box" ? Fields(cmd, BoxFields) : new Row { ["IsDeleted"] = true };
                    if (action == "box") data["ContainerNo"] = string.Concat(data.Text("ContainerNo").Where(c => !char.IsWhiteSpace(c))).ToUpperInvariant();
                    else Require(box != null && (await db.Query("""
                    select Id from dbo.tb_OdrHy_GoodsInfo where ContainerId=@cid and IsDeleted=0
                    union all select Id from dbo.tb_Order_ServiceAttn where ContainerId=@cid and IsDeleted=0
                    union all select Id from dbo.tb_Order_ServiceCost where ContainerId=@cid and IsDeleted=0
                    """, new { cid = cmd.ContainerId })).Count == 0, "该柜已有商品、附件或费用");
                    await SaveRow(cmd, id, Box, box ?? new(), data, cmd.ContainerId); break;
                }
            case "goods":
            case "removeGoods":
                {
                    Require(open);
                    var old = await GoodsItem();
                    var data = new Row { ["IsDeleted"] = true };
                    if (action == "goods")
                    {
                        data = Fields(cmd, GoodsFields);
                        Require(invoice.Count == 0 || invoice.Text("Currency") == data.Text("Currency"), "商品币种与发票不一致");
                        data["ContainerId"] = cmd.ContainerId; data["InvoiceId"] = invoice.GetValueOrDefault("Id");
                    }
                    else Require(old.Count > 0);
                    await SaveRow(cmd, id, Goods, old, data, cmd.ContainerId); break;
                }
            case "fee":
                {
                    Require(status is 30 or 90);
                    var data = Fields(cmd, "Direction* FeeItemId* SupplierId Quantity* Unit UnitPrice* Currency* TaxRate Amount* Remark");
                    var direction = data.Number("Direction");
                    Require(direction == 1 || direction == 2 && data.Number("SupplierId") > 0, "应付费用请选择供应商");
                    if (direction == 1) { data["CustomerId"] = order["CustomerId"]; data["SupplierId"] = null; }
                    data["ContainerId"] = cmd.ContainerId;
                    await SaveRow(cmd, id, Cost, new(), data, cmd.ContainerId); break;
                }
            case "file":
                {
                    Require(status != 99);
                    var data = Fields(cmd, "DocType* OssFileId* Remark");
                    var doc = data.Text("DocType");
                    Require(doc is not ("签收凭证" or "还柜凭证") || box != null, "凭证必须选择货柜");
                    Require(doc != "报关单" || box == null, "报关单属于整票");
                    await db.One("""
                    select Id from LinkWinFile.dbo.vw_File_FormFile where Id=@file and OwnerId=@id and OwnerKey='sea-order'
                    and AreaName='bzss' and AppName='LinkWin' and isnull(IsDeleted,0)=0
                    """, new { id, file = data["OssFileId"] });
                    data["ContainerId"] = cmd.ContainerId;
                    if (doc is "发票" or "商业发票") data["InvoiceId"] = invoice.GetValueOrDefault("Id");
                    var template = await db.Query("""
                    select top 1 a.Id,a.NeAudit from dbo.tb_Base_Serv4ItemAttn a join dbo.tb_Base_Services s on s.ServItemId=a.ServItemId
                    where s.ServNameId=@product and s.IsDeleted=0 and s.IsActived=1 and isnull(a.IsDeleted,0)=0 and a.FileNameCn=@doc
                    """, new { product, doc });
                    if (template.Count > 0) { data["ServItemAttnId"] = template[0]["Id"]; data["NeAudit"] = template[0]["NeAudit"]; }
                    data["VersionNo"] = (await db.One("select count(*)+1 V from dbo.tb_Order_ServiceAttn where OrderId=@id and DocType=@doc and isnull(ContainerId,0)=@cid", new { id, doc, cid = cmd.ContainerId ?? 0 }))["V"];
                    await SaveRow(cmd, id, Attachment, new(), data, cmd.ContainerId); break;
                }
            case "sendDocs":
                Require(status == 30 && stage == 0 && bill.Text("WaybillNo") != "", "请先录入提单");
                changes["Status1"] = 10; break;
            case "passDocs":
            case "rejectDocs":
                {
                    Require(status == 30 && stage == 10);
                    var pass = action == "passDocs";
                    if (pass)
                    {
                        foreach (var doc in config.GetSection("SeaOrders:RequiredDocuments").Get<string[]>() ?? [])
                            await Proof(id, null, doc);
                        var data = Fields(cmd, "ClearanceMode* BrokerId");
                        var mode = data.Number("ClearanceMode");
                        Require(mode == 1 || (mode == 2 || mode == 3 && delivery) && data.Number("BrokerId") > 0, "外包需选择供应商，整段外包仅限清派");
                        await WriteBill(data);
                        changes["Status1"] = mode == 1 ? 20 : 40;
                    }
                    else { Require(reason != "", "请填写补件原因"); changes["Status1"] = 0; }
                    await db.Query("""
                    update dbo.tb_Order_ServiceAttn set AuditResult=@result,AuditorId=@uid,AuditTime=sysutcdatetime(),AuditMemo=@reason
                    where OrderId=@id and IsDeleted=0 and NeAudit=1 and ContainerId is null and AuditTime is null
                    """, new { id, result = pass ? 1 : 2, uid = user.UserId, reason });
                    break;
                }
            case "masar":
                {
                    Require(status == 30 && stage == 20);
                    var data = Fields(cmd, "MasarSeenAt*");
                    data["DeadlineAt"] = ((DateTime)data["MasarSeenAt"]!).AddHours(24);
                    await WriteBill(data); break;
                }
            case "declare":
                Require(status == 30 && stage == 20 && bill.GetValueOrDefault("MasarSeenAt") != null, "请先登记 MASAR 时间");
                await Proof(id, null, "报关单");
                await WriteBill(Fields(cmd, "DeclarationNo* SubmittedAt* ExternalRefNo"));
                changes["Status1"] = 30; break;
            case "bulkClose":
                Require(order.Text("TypeCode") == "XZC" && boxes.Count == 0 && status == 30 && stage is 30 or 40 && reason != "", "请核对散装船完结依据");
                changes["Statusi"] = 90; changes["Status1"] = 90; changes["ClosedAt"] = DateTime.Now; break;
            default:
                Require(status == 30 && stage is 30 or 40 or 50 && box != null, "请选择当前订单的有效货柜");
                var targets = new List<Row> { box! };
                foreach (var target in cmd.AdditionalTargets ?? [])
                {
                    var item = boxes.SingleOrDefault(x => x.Number("Id") == target.ContainerId);
                    Require(item != null && item.Text("RowVer") == target.RowVer && !targets.Contains(item), "目标柜重复、已更新或不属于本单");
                    targets.Add(item!);
                }
                if (stage != 50) await Split(cmd, boxes, targets, bill, changes);
                foreach (var target in targets)
                    await OperateBox(cmd, target, boxes, bill, delivery, stage, changes);
                break;
        }
        await db.Update(Header, id, id, changes);
        if (changes.Count > 0) await TrackChange(cmd, id, null, action, order, changes, changes.ContainsKey("Statusi") ? "Statusi" : "Status1");
        return id;
    });

    async Task SaveRow(SeaCommand cmd, long id, string table, Row old, Row data, long? target = null)
    {
        if (old.Count == 0)
        {
            data["OrderId"] = id;
            var rowId = await db.Insert(table, data);
            if (table == Box) target = rowId;
            data["Id"] = rowId;
        }
        else
        {
            await db.Update(table, id, old.Number("Id"), data);
            data["Id"] = old.Number("Id");
        }
        await TrackChange(cmd, id, target, cmd.Action, old, data, "Statusi");
    }
    async Task LinkInvoice(long id, long invoice) =>
        await db.Query("""
        update dbo.tb_OdrHy_GoodsInfo set InvoiceId=@invoice where OrderId=@id and IsDeleted=0 and InvoiceId is null;
        update dbo.tb_Order_ServiceAttn set InvoiceId=@invoice where OrderId=@id and IsDeleted=0 and InvoiceId is null
            and DocType in (N'发票',N'商业发票')
        """, new { id, invoice });

    async Task Proof(long id, long? cid, string doc)
    {
        Require((await db.Query("""
            select top 1 a.Id from dbo.tb_Order_ServiceAttn a join LinkWinFile.dbo.vw_File_FormFile f on f.Id=a.OssFileId
            where a.OrderId=@id and isnull(a.ContainerId,0)=@box and a.DocType=@doc and a.IsDeleted=0
            and f.OwnerKey='sea-order' and f.OwnerId=@id and isnull(f.IsDeleted,0)=0
            """, new { id, box = cid ?? 0, doc })).Count > 0, "请先上传" + doc);
    }
}
