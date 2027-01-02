using static LinkWin.Repo.Bzss.Order.SeaTables;
using System.Globalization;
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

    const string HeaderFields = "CustomerId* ServTypeId* ServNameId* CustAgentId* OrderDate* Remark";
    const string BillFields = "WaybillNo* CarrierId Vessel VoyageNo OriginPortName DestPortName CustomsPortId CustomsId ETA ArrivedAt DischargedAt ShipperName ConsigneeId* BrokerAuthCode* ConsigneeName Packages GrossWeight Volume Remark";
    const string InvoiceFields = "InvoiceNo* InvoiceDate ExporterName Currency* TtlAmount Remark";
    const string GoodsFields = "LineNo GoodsName* GoodsSpec HsCode CountryName SaberNo Unit Quantity Price Amount Currency* NWeight GWeight Measurement Remark";
    const string BoxFields = "ContainerNo* SizeType SealNo Packages GrossWeight Volume DeliveryAddress ReceiverName ReceiverPhone Remark";
    // Keep the write allowlist separate for each operation. A star marks mandatory input.
    static Row Fields(SeaCommand command, string spec, bool draft = false)
    {
        var data = new Row();
        foreach (var field in spec.Split(' ', StringSplitOptions.RemoveEmptyEntries))
        {
            var key = field.TrimEnd('*');
            var raw = command.Values.GetValueOrDefault(key);
            var value = raw.ValueKind is JsonValueKind.Undefined or JsonValueKind.Null ? "" : raw.ToString().Trim();
            if (draft && value == "") data[key] = null;
            else if (key is "ServTypeId" or "ConsigneeId")
            {
                Require(int.TryParse(value, out var selectedId) && selectedId > 0,
                    key == "ConsigneeId" ? "请选择收货主体" : "请选择业务子类");
                data[key] = selectedId;
            }
            else if (value == "")
            {
                Require(!field.EndsWith('*'), key switch
                {
                    "BrokerAuthCode" when data.Number("CustomsPortId") <= 0 => "请选择清关口岸",
                    "CustAgentId" => "请选择清关代理",
                    "BrokerAuthCode" => "请选择清关授权码",
                    "WaybillNo" => "请填写提单号",
                    "InvoiceNo" => "请填写发票号",
                    "Currency" => "请填写币种",
                    _ => "缺少必填项 " + key
                });
                data[key] = null;
            }
            else if (key is "CustAgentId" or "CustomerId" or "ServNameId" or "CarrierId" or "CustomsPortId" or "CustomsId" or "YardId" or "ReturnYardId")
            {
                Require(int.TryParse(value, out var referenceId) && referenceId > 0, key + " 必须为 1 至 2147483647 的整数");
                data[key] = referenceId;
            }
            else if (key.EndsWith("Id") || key is "LineNo" or "Packages" or "PayFeeType" or "PickupMode" or "ClearanceMode")
            {
                Require(int.TryParse(value, out var id) && id > 0, "编号或数量无效 " + key);
                data[key] = id;
            }
            else if (key.EndsWith("At") || key.EndsWith("Time") || key.EndsWith("Date") || key is "LastReturnDay" or "ETA")
            {
                var styles = key.EndsWith("Date") || key == "LastReturnDay"
                    ? DateTimeStyles.None : DateTimeStyles.AssumeUniversal | DateTimeStyles.AdjustToUniversal;
                Require(DateTime.TryParse(value, CultureInfo.InvariantCulture, styles, out var at), "日期时间无效 " + key);
                data[key] = at;
            }
            else if (key == "NeedReturn")
            {
                Require(bool.TryParse(value, out var flag), "请选择是或否"); data[key] = flag;
            }
            else if (key is "Volume" or "GrossWeight" or "Quantity" or "Price" or "Amount" or "TaxRate" or "UnitPrice" or "TtlAmount" or "NWeight" or "GWeight" or "Measurement")
            {
                Require(decimal.TryParse(value, NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out var amount), "数值无效 " + key);
                data[key] = amount;
            }
            else if (key is "ShipperName" or "ExporterName")
            {
                Require(raw.ValueKind == JsonValueKind.String && value.Length <= 200,
                    key == "ShipperName" ? "发货人须为 200 字以内的名称" : "出口商须为 200 字以内的名称");
                data[key] = value;
            }
            else if (key == "Currency")
            {
                Require(value.Length == 3 && value.All(char.IsAsciiLetter), "币种须为三位字母代码"); data[key] = value.ToUpperInvariant();
            }
            else data[key] = value;
        }
        return data;
    }

    async Task TrackChange(SeaCommand cmd, int id, int? box, string action, Row before, Row after, string state)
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

    async Task<Row> Product(Row values, bool draft = false)
    {
        var product = values.Number("ServNameId");
        if (!draft)
        {
            Require(values.Number("CustomerId") > 0, "请选择客户");
            Require(values.Number("ServTypeId") > 0, "请选择业务子类");
            Require(product > 0, "请选择产品");
        }
        var kind = await db.ReadProductAsync(product, values.Number("ServTypeId"), values.Number("CustomerId"));
        Require(kind.Count > 0 && kind.Number("DetailType") is 1 or 2 or 3,
            "请选择有效的客户、业务子类和海运产品");
        if (product == 0)
        {
            kind["NeedDelivery"] = false;
            return kind;
        }
        var parts = await db.ReadPartsAsync(product);
        Require(
            parts.Any(x => x.Text("Code") == "HYCG") &&
            parts.All(x => x.Text("Code") is "HYCG" or "HYPS" && x.Number("ServKindId") == kind.Number("Id") &&
            x.Number("IsActived") == 1 && x.Number("IsDeleted") == 0 && x["SortIndex"] != null)
            && parts.DistinctBy(x => x.Number("SortIndex")).Count() == parts.Count
            && parts.DistinctBy(x => x.Number("Id")).Count() == parts.Count, "请选择已配置清关或清关派送的海运产品，检查组成和排序");
        kind["NeedDelivery"] = parts.Any(x => x.Text("Code") == "HYPS");
        return kind;
    }

    async Task ValidateBrokerCode(Row bill)
    {
        Require(bill.Number("ConsigneeId") > 0, "请选择收货主体");
        Require(bill.Number("CustomsPortId") > 0, "请选择清关口岸");
        var code = bill.Text("BrokerAuthCode").Trim();
        Require(code.Length > 0, "请选择清关授权码");
        var codes = await db.BrokerCodesAsync((int)bill.Number("ConsigneeId"), (int)bill.Number("CustomsPortId"));
        Require(codes.Contains(code, StringComparer.Ordinal), "清关授权码无效，请按收货主体和清关口岸重新选择");
    }

    async Task<Row> PrepareBill(SeaCommand cmd, bool draft = false)
    {
        var data = Fields(cmd, BillFields, draft);
        foreach (var (field, label) in new[] { ("OriginPortName", "起运港"), ("DestPortName", "目的港") })
        {
            if (data[field] is string port)
                Require(port.Length <= 100 && await db.FitsVarcharAsync(port, 100), $"{label}名称超过 100 字节或包含不支持的字符");
        }
        if (data["ConsigneeId"] is int consigneeId)
            Require(await db.IsConsigneeAsync(consigneeId), "请选择有效的收货主体");
        if (!draft || data["BrokerAuthCode"] != null) await ValidateBrokerCode(data);
        if (data["CustomsId"] is int customsId)
            Require(await db.IsCustomsAsync(customsId), "请选择有效的海关");
        if (data["CarrierId"] is int carrierId)
            Require(await db.IsCarrierAsync(carrierId), "请选择有效的船公司");
        return data;
    }

    async Task<int> PrepareHeader(Row data, bool draft = false)
    {
        if (data["CustAgentId"] is int agentId)
            Require(await db.IsCustAgentAsync(agentId), "请选择有效的清关代理");
        var context = await Product(data, draft);
        data["NeedDelivery"] = context["NeedDelivery"];
        data["ServKindId"] = context.Number("Id");
        data["SaleManId"] = context["SaleManId"];
        data["OperatorId"] = context["MercherId"];
        return context.Number("DetailType");
    }

    public Task<int> Execute(SeaCommand cmd) => Execute(cmd, null);

    public Task<object> SaveAttachment(SeaOrderAttachment input) => db.RunTransactionAsync<object>(async () =>
    {
        var id = input.OrderId;
        Require(input.RequestId != Guid.Empty && input.FormFileId is null or > 0, "附件请求无效");
        var order = await db.LockOrderAsync(id);
        Require(order.Text("RowVer") == input.RowVer, "订单已更新，请重新打开订单");
        Require(order.Number("Status1i") is 1 or 10 or 40 ||
            order.Number("Status1i") == 30 && order.Number("Status2i") == 0);
        var original = await db.ReadAttachmentAsync(id, input.AttachmentId);
        Require(original.Number("IsApplicable") == 1 && original["ContainerId"] == null &&
            (original.Number("ServStatusId") == 0 ? original.Number("NeAudit") == 1 :
                original.Number("AttachmentObject") == 1 && original.Number("ServStatusId") == order.Number("Status2Id")) &&
            original.Text("AttnType") is not ("签收凭证" or "还柜凭证"), "请选择本单需要审核的整票附件");
        Require(original.Number("IsQuoted") == 0, "已引用的附件不可修改");
        var uploaded = original.Number("IsUpload") == 1 && original.Number("FormFileId") > 0;
        Require(uploaded || input.FormFileId != null, "该附件尚未上传");
        var file = input.FormFileId is int fileId ? await db.RequireAttachmentAsync(id, fileId) : null;
        var action = file == null ? "removeOrderFile" : uploaded ? "replaceOrderFile" : "uploadOrderFile";
        var cmd = new SeaCommand(input.RequestId, action, id, input.RowVer, null, null, input.AttachmentId, new());
        // 只更新订单生成的附件行，保留模板信息，旧文件的审核和提取结果不能沿用。
        var data = new Row
        {
            ["FormFileId"] = input.FormFileId ?? 0, ["IsUpload"] = file != null,
            ["FileNameO"] = file?["FileNameO"], ["FileNameN"] = file?["FileNameN"],
            ["UploadTime"] = file == null ? null : DateTime.UtcNow,
            ["IsExtract"] = false, ["IsAudit"] = false, ["AuditResult"] = null,
            ["AuditerId"] = null, ["AuditTime"] = null, ["AuditMemo"] = null
        };
        await SaveRow(cmd, id, Attachment, original, data);
        await db.Update(Header, id, id, new());
        var updated = await db.ReadAttachmentAsync(id, input.AttachmentId);
        await ResolveAttachmentsAsync([updated]);
        return new { rowVer = (await db.LockOrderAsync(id)).Text("RowVer"), file = updated };
    });

    public Task<int> SaveEditor(SeaEditor input) => Execute(new SeaCommand(input.RequestId,
        input.OrderId == 0 ? "create" : "saveOrder", input.OrderId, input.RowVer, null, null, null, input.Values), input);

    public Task<int> SubmitForReview(SeaEditor input) => Execute(new SeaCommand(input.RequestId,
        "confirm", input.OrderId, input.RowVer, null, null, null, input.Values), input);

    Task<int> Execute(SeaCommand cmd, SeaEditor? editor) => db.RunTransactionAsync(() => ExecuteCore(cmd, editor));

    async Task<int> ExecuteCore(SeaCommand cmd, SeaEditor? editor, bool automatic = false)
    {
        Require(cmd.RequestId != Guid.Empty, "缺少请求标识");
        Require(cmd.AdditionalTargets is not { Length: > 0 } || cmd.Action is "inspect" or "release", "该操作不支持批量处理");
        int id = cmd.OrderId;
        var action = cmd.Action;

        if (action == "create")
        {
            var data = Fields(cmd, HeaderFields);
            if (await db.FindCreatedOrderAsync(cmd.RequestId) is int existing) return existing;
            var initialDetail = await PrepareHeader(data);
            var orderNo = await codex.GenerateAsync("OrderNoHY");
            Require(!string.IsNullOrWhiteSpace(orderNo), "海运订单号生成失败，请检查 OrderNoHY 编号规则");
            data["OrderNo"] = orderNo;
            await StartFlow(data);
            data["IsDeleted"] = false;
            id = await db.Insert(Header, data);
            await db.SyncAttachmentsAsync(id, data.Number("ServNameId"), data.Number("ServTypeId"));
            if (editor != null) await SaveDetails(editor, cmd, id, new(), new(), [], initialDetail);
            data["CostRules"] = await GenerateCosts(id, data, false);
            await TrackChange(cmd, id, null, action, new(), data, "Status1i");
            return id;
        }
        var order = await db.LockOrderAsync(id);
        if (action == "rollback") Require(await db.CanRollbackAsync(), "仅管理员可退回上一步");
        var prior = await db.ReadPriorActionsAsync(id, cmd.RequestId.ToString());
        if (prior.Count > 0)
        {
            Require(prior.Any(x => x.Text("EventCode") == action && (cmd.ContainerId == null || x.Number("ContainerId") == cmd.ContainerId)), "请求标识已使用");
            return id;
        }
        Require(order.Text("RowVer") == cmd.RowVer, "订单已更新，请重新打开详情");
        var status = order.Number("Status1i");
        var stage = order.Number("Status2i");
        var configured = status is 1 or 2 or 3 or 4 or 8 or 9;
        var editable = status is 1 or 10 or 40;
        var open = editable || (status == 30 && stage == 0);
        var bill = (await db.ReadBillAsync(id)).SingleOrDefault() ?? new();
        var boxes = await db.LockContainersAsync(id);
        var box = boxes.SingleOrDefault(x => x.Number("Id") == cmd.ContainerId);
        if (cmd.ContainerId != null) Require(box != null && box.Text("RowVer") == cmd.ContainerVersion, "货柜不属于本单或已更新");
        var invoice = (await db.ReadInvoiceAsync(id)).SingleOrDefault() ?? new();
        var changes = new Row();
        var reason = cmd.Values.GetValueOrDefault("Reason").ToString().Trim();
        var detail = order.Number("DetailType");
        Require(detail != 2 || cmd.ContainerId == null, "该业务子类不使用货柜明细");
        var product = order.Number("ServNameId");
        var delivery = order["NeedDelivery"] as bool? ?? (await db.ReadPartsAsync(product)).Any(x => x.Text("Code") == "HYPS");

        async Task<Row> GoodsItem() => cmd.ItemId == null ? new() : await db.ReadGoodsItemAsync(id, cmd.ItemId);
        async Task WriteBill(Row data)
        {
            await db.Update(Bill, id, bill.Number("Id"), data);
            await TrackChange(cmd, id, null, action + "Bill", bill, data, "Status2i");
        }
        switch (action)
        {
            case "rollback":
                Require(cmd.ContainerId == null && cmd.ItemId == null && cmd.Values.GetValueOrDefault("Reason").ValueKind == JsonValueKind.String
                    && reason.Length is > 0 and <= 500, "请填写退回原因，最多 500 字");
                await Rollback(cmd, order, boxes, bill);
                return id;
            case "advanceY" or "advanceN" or "cancel" when configured:
                Require(action != "advanceY" || box != null, "请使用对应的提交审核、资料审核或申报操作");
                Require(action == "advanceY" || reason != "", "请填写原因");
                Require(status != 2 || await CanApprove(), "无审核权限");
                await Advance(cmd, order, boxes, box, changes, action == "advanceY");
                break;
            case "saveOrder" or "confirm" when editor != null:
                Require(action == "confirm" ? status is 1 or 10 : open);
                if (editable)
                {
                    var draft = action == "saveOrder";
                    changes = Fields(cmd, HeaderFields, draft);
                    detail = await PrepareHeader(changes, draft);
                    if (action == "confirm" && !configured) changes["Status1i"] = 20;
                }
                else
                {
                    Require(cmd.Values.Count == 0, "执行中的订单不可修改委托信息");
                    await TrackChange(cmd, id, null, action, order, new(), "Status1i");
                }
                break;
            case "edit":
                Require(editable);
                changes = Fields(cmd, HeaderFields);
                detail = await PrepareHeader(changes);
                break;
            case "submit":
                Require(status == 40);
                Require(order["OrderDate"] != null, "请选择订单日期");
                Require(order.Number("CustAgentId") > 0, "请选择清关代理");
                await Product(order);
                changes["Status1i"] = 10; break;
            case "confirm":
                Require(status is 1 or 10);
                Require(order["OrderDate"] != null, "请选择订单日期");
                Require(order.Number("CustAgentId") > 0, "请选择清关代理");
                await Product(order);
                if (!configured) changes["Status1i"] = 20; break;
            case "approve": Require(status == 20 && await CanApprove(), "无审核权限或状态已改变"); changes["Status1i"] = 30; break;
            case "reject":
                Require((status == 10 || status == 20 && await CanApprove()) && reason != "", "请检查退回权限并填写原因");
                changes["Status1i"] = 40; break;
            case "cancel": Require(editable && reason != "", "请填写取消原因"); changes["Status1i"] = 99; break;
            case "bill":
                {
                    Require(open || status == 2 && bill.Count == 0);
                    var data = await PrepareBill(cmd);
                    await SaveRow(cmd, id, Bill, bill, data); break;
                }
            case "invoice":
                {
                    Require(open);
                    var data = Fields(cmd, InvoiceFields);
                    Require(detail == 1 || !await db.HasOtherCurrencyAsync(id, data.Text("Currency")), "商品币种与发票不一致");
                    await SaveRow(cmd, id, Invoice, invoice, data);
                    if (detail != 1) await db.LinkInvoiceAsync(id, data.Number("Id"));
                    break;
                }
            case "box":
            case "removeBox":
                {
                    Require(detail != 2, "该业务子类不使用货柜明细");
                    Require(open || action == "box" && status == 30 && stage is 30 or 40 && box == null);
                    var data = action == "box" ? Fields(cmd, BoxFields) : new Row { ["IsDeleted"] = true };
                    if (action == "box") data["ContainerNo"] = string.Concat(data.Text("ContainerNo").Where(c => !char.IsWhiteSpace(c))).ToUpperInvariant();
                    else Require(box != null && !await db.HasContainerReferencesAsync(cmd.ContainerId), "该柜已有商品、附件或费用");
                    await SaveRow(cmd, id, Box, box ?? new(), data, cmd.ContainerId); break;
                }
            case "goods":
            case "removeGoods":
                {
                    Require(open);
                    Require(detail != 1, "该业务子类不使用商品明细");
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
            case "fee" or "feeApply" or "feeCustomer" or "feeApprove" or "feeReturn" or "feePaid":
                Require(status is 1 or 2 or 3 or 4 or 8 or 10 or 20 or 30 or 40 or 90, "当前订单不可办理费用");
                await ProcessCost(cmd, reason);
                break;
            case "auditFile":
                {
                    Require(cmd.ItemId > 0 && cmd.ContainerId == null && await CanApprove(), "无审核权限或未选择附件");
                    var original = await db.ReadAttachmentAsync(id, cmd.ItemId.GetValueOrDefault());
                    var scope = original.Number("ContainerId");
                    var current = scope == 0 ? order : boxes.SingleOrDefault(x => x.Number("Id") == scope);
                    var review = status is 2 or 20 || status == 30 && stage == 10;
                    Require(original.Number("IsApplicable") == 1 && original.Number("NeAudit") == 1 &&
                        (review && scope == 0 && (original.Number("ServStatusId") == 0 || original.Number("AttachmentStage") is 10 or 20)
                        || status is 3 or 4 && current != null && original.Number("ServStatusId") > 0 &&
                            original.Number("ServStatusId") == current.Number("Status2Id")), "该附件不在当前审核范围内");
                    Require(original.Number("IsUpload") == 1 && original.Number("FormFileId") > 0, "请先上传附件");
                    var data = Fields(cmd, "FormFileId* AuditResult* AuditMemo");
                    Require(data.Number("FormFileId") == original.Number("FormFileId"), "附件已更新，请重新打开详情");
                    data.Remove("FormFileId");
                    Require(int.TryParse(data.Text("AuditResult"), out var result) && result is 1 or 2, "请选择审核结果");
                    Require(result != 2 || data.Text("AuditMemo") != "", "请填写退回原因");
                    data["AuditResult"] = result;
                    data["IsAudit"] = true;
                    data["AuditerId"] = user.UserId;
                    data["AuditTime"] = DateTime.UtcNow;
                    await SaveRow(cmd, id, Attachment, original, data);
                    break;
                }
            case "file":
                {
                    Require(status is not (8 or 9 or 90 or 99));
                    var data = Fields(cmd, "AttachmentId* FormFileId* Remark");
                    var attachmentId = data.Number("AttachmentId");
                    data.Remove("AttachmentId");
                    var original = await db.ReadAttachmentAsync(id, attachmentId);
                    Require(original.Number("IsApplicable") == 1, "附件规则已不适用");
                    var doc = original.Text("AttnType");
                    if (original.Number("ServStatusId") > 0)
                    {
                        Require((original.Number("AttachmentObject") == 2) == (box != null) &&
                            original.Number("ServStatusId") == (box ?? order).Number("Status2Id"), "请在指定业务阶段上传附件");
                    }
                    else
                    {
                        Require(doc is not ("签收凭证" or "还柜凭证") || box != null, "凭证必须选择货柜");
                        Require(doc != "报关单" || box == null, "报关单属于整票");
                    }
                    var file = await db.RequireAttachmentAsync(id, data.Number("FormFileId"));
                    data["FileNameO"] = file["FileNameO"];
                    data["FileNameN"] = file["FileNameN"];
                    data["IsUpload"] = true;
                    data["UploadTime"] = DateTime.UtcNow;
                    data["IsAudit"] = false;
                    data["IsExtract"] = false;
                    data["IsQuoted"] = false;
                    data["IsDeleted"] = false;
                    if (original.Number("IsUpload") != 0 || original.Number("FormFileId") != 0 || original.Number("IsQuoted") != 0)
                    {
                        // 多柜或补传时沿用订单创建时的模板快照，保留之前的文件。
                        foreach (var key in new[] { "ServItemAttnId", "ServAttnId", "ServStatusId", "AttnType", "IsNeedful", "NeAudit", "NeExtract" })
                            data[key] = original[key];
                        await SaveRow(cmd, id, Attachment, new(), data, cmd.ContainerId);
                    }
                    else await SaveRow(cmd, id, Attachment, original, data, cmd.ContainerId);
                    break;
                }
            case "sendDocs":
                Require(status == 30 && stage == 0 && bill.Text("WaybillNo") != "", "请先录入提单");
                changes["Status2i"] = 10; break;
            case "returnDocs":
                Require(status == 2 && cmd.ContainerId == null && cmd.ItemId == null && await CanApprove(),
                    "无审核权限或订单已不在待审核状态");
                Require(cmd.Values.GetValueOrDefault("Reason").ValueKind == JsonValueKind.String
                    && reason.Length is > 0 and <= 500, "请填写退回原因，最多 500 字");
                await ReturnToPending(order, changes);
                break;
            case "passDocs":
            case "rejectDocs":
                {
                    Require(status == 30 && stage == 10 || status == 2 && action == "passDocs" && await CanApprove());
                    if (configured) Require(bill.Text("WaybillNo") != "", "请先录入提单");
                    var pass = action == "passDocs";
                    if (pass)
                    {
                        Require(!await db.HasReturnedDocumentsAsync(id), "有文件审核未通过，请退回资料上传");
                        var missing = await MissingRequiredNamesAsync(id, order.Number("Status2Id"), reviewing: true);
                        Require(missing.Length == 0, "请补齐必需资料：" + string.Join("、", missing));
                        var data = Fields(cmd, "ClearanceMode* CustAgentId*");
                        var mode = data.Number("ClearanceMode");
                        Require(mode is 1 or 2 || mode == 3 && delivery, "清关方式无效，整段外包仅限清派");
                        var agentId = data.Number("CustAgentId");
                        Require(await db.IsCustAgentAsync(agentId), "请选择有效的清关代理");
                        if (agentId != order.Number("CustAgentId")) changes["CustAgentId"] = agentId;
                        await WriteBill(new Row { ["ClearanceMode"] = mode });
                        if (configured) await Advance(cmd, order, boxes, box, changes, true);
                        else changes["Status2i"] = mode == 1 ? 20 : 40;
                    }
                    else { Require(reason != "", "请填写补件原因"); changes["Status2i"] = 0; }
                    await db.ReviewDocumentsAsync(id, pass ? 1 : 2, reason);
                    break;
                }
            case "masar":
                {
                    Require(status == 3 && stage == 30 || status == 30 && stage == 20);
                    var data = Fields(cmd, "MasarSeenAt*");
                    data["DeadlineAt"] = ((DateTime)data["MasarSeenAt"]!).AddHours(24);
                    data["MasarSource"] = automatic ? 2 : 1;
                    data["MasarCheckMsg"] = "Registered";
                    if (automatic && bill.GetValueOrDefault("MasarCandidateAt") == null)
                    {
                        data["MasarCheckAt"] = DateTime.UtcNow;
                        data["MasarCheckCount"] = bill.Number("MasarCheckCount") + 1;
                        data["MasarFailCount"] = 0;
                        data["MasarRequestId"] = cmd.RequestId;
                    }
                    data["MasarNextAt"] = null;
                    data["MasarPaused"] = true;
                    data["MasarLease"] = null;
                    data["MasarLeaseUntil"] = null;
                    await WriteBill(data);
                    if (configured)
                    {
                        await Advance(cmd, order, boxes, box, changes, true);
                        await db.NoticeMasar(id, bill.Number("Id"), "Registered", (DateTime)data["MasarSeenAt"]!);
                    }
                    break;
                }
            case "declare":
                Require((status == 3 && stage == 31 || status == 30 && stage == 20) && bill.GetValueOrDefault("MasarSeenAt") != null, "请先登记 MASAR 时间");
                // 配置流程按当前上传状态核对，保留旧流程及未指定阶段的报关单要求。
                if (!configured || await db.HasUnstagedDeclarationAsync(id)) await Proof(id, null, "报关单");
                var declaration = Fields(cmd, "DeclarationNo* SubmittedAt* ExternalRefNo");
                await WriteBill(declaration);
                changes["DeclarationNo"] = declaration["DeclarationNo"];
                if (configured) await Advance(cmd, order, boxes, box, changes, true);
                else changes["Status2i"] = 30;
                break;
            case "bulkClose":
                Require(order.Text("TypeCode") == "XZC" && boxes.Count == 0 && status == 30 && stage is 30 or 40 && reason != "", "请核对散装船完结依据");
                changes["Status1i"] = 90; changes["Status2i"] = 90; changes["ClosedAt"] = DateTime.UtcNow; break;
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
        // 重新选择产品或子类时，待确认状态可能对应不同的定义。
        var scopeChanged = changes.ContainsKey("ServNameId") && (changes.Number("ServNameId") != product ||
            changes.Number("ServTypeId") != order.Number("ServTypeId"));
        if (scopeChanged && changes.Number("ServTypeId") != order.Number("ServTypeId"))
        {
            Require(detail != 2 || boxes.Count == 0, "已有货柜明细，请先处理后再更换业务子类");
            Require(detail != 1 || order.Number("DetailType") == 1 || (await db.ReadReviewDetailsAsync(id)).Number("HasGoods") == 0,
                "已有商品明细，请先处理后再更换业务子类");
        }
        if (status == 1 && scopeChanged)
        {
            var flow = new Flow(await db.ReadFlowAsync(order.Number("ServKindId"),
                changes.Number("ServTypeId"), changes.Number("ServNameId")));
            flow.SetHeader(changes, flow.Pending());
            Require(changes.Number("Status1i") == status, "新业务范围的待确认状态配置不一致");
        }
        if (scopeChanged && changes.Number("ServNameId") > 0)
            await db.SyncAttachmentsAsync(id, changes.Number("ServNameId"), changes.Number("ServTypeId"));
        if (action == "confirm")
        {
            var missing = await MissingRequiredNamesAsync(id, (changes.ContainsKey("Status2Id") ? changes : order).Number("Status2Id"));
            Require(missing.Length == 0, "提交审核前请上传必传附件：" + string.Join("、", missing));
        }
        if (editor != null || action == "confirm")
            await SaveDetails(editor, cmd, id, bill, invoice, boxes, detail);
        List<Row>? newRules = null;
        if (scopeChanged || action == "box" && box == null || editor?.Boxes.Any(x => x.Key < 0) == true)
        {
            var saved = await db.SavedCostRulesAsync(id);
            if (saved != null)
            {
                if (scopeChanged) newRules = await GenerateCosts(id, changes, true);
                else await db.GenerateCostsAsync(id, saved, false);
            }
        }
        if (action == "confirm")
        {
            // 编辑器仅提交变更行，按本次增删后的有效明细校验。
            var details = await db.ReadReviewDetailsAsync(id);
            if (detail != 2)
            {
                Require(details.Number("HasBox") == 1, "提交审核前请至少添加一条货柜明细");
                Require(details.Number("MissingContainerNo") == 0, "请填写柜号");
            }
            if (detail != 1)
            {
                Require(details.Number("HasGoods") == 1, "提交审核前请至少添加一条商品明细");
                Require(details.Number("MissingGoodsName") == 0, "请填写商品名称");
                Require(details.Number("MissingCurrency") == 0, "请填写商品币种");
            }
            if (configured) await Advance(cmd, order, boxes, box, changes, true);
        }
        // 历史流程的数字不能用新目录中碰巧相同的状态值补 ID。
        if (!configured && (changes.ContainsKey("Status1i") || changes.ContainsKey("Status2i")))
        {
            changes["Status1Id"] = null;
            changes["Status2Id"] = null;
        }
        if (!configured && changes.Number("Status1i") == 90)
            await CheckRequiredCosts(id, null, -1, -1, true);
        await db.Update(Header, id, id, changes);
        if (newRules != null) changes["CostRules"] = newRules;
        if (changes.Count > 0) await TrackChange(cmd, id, null, action, order, changes,
            configured && changes.ContainsKey("Status2i") ? "Status2i" : changes.ContainsKey("Status1i") ? "Status1i" : "Status2i");
        return id;
    }

    async Task SaveRow(SeaCommand cmd, int id, string table, Row old, Row data, int? target = null)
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
            if (table == Box && data.Number("IsDeleted") == 1)
                await db.RemoveUnusedCostsAsync(id, old.Number("Id"));
            await db.Update(table, id, old.Number("Id"), data);
            data["Id"] = old.Number("Id");
        }
        await TrackChange(cmd, id, target, cmd.Action, old, data,
            table == Box ? "Status2i" : table == Cost ? "CostStatusi" : "Statusi");
    }
    async Task Proof(int id, int? cid, string doc)
    {
        Require(await db.HasProofAsync(id, cid ?? 0, doc), "请先上传" + doc);
    }
}
