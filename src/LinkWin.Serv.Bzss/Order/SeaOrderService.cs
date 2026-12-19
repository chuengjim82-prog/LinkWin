using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Order;
using LinkWin.Repo.Bzss.Order;
using LinkWin.Repository;
using Microsoft.Extensions.Configuration;

namespace LinkWin.Serv.Bzss.Order;

public sealed partial class SeaOrderService(SeaRepository db, ICurrentUser user, IConfiguration config)
{
    const string Header = "tb_Order_BaseInfo", Bill = "tb_Order_Waybill", Box = "tb_OdrHy_Container",
        Invoice = "tb_Order_Invoice", Goods = "tb_OdrHy_GoodsInfo", Attachment = "tb_Order_ServiceAttn",
        Cost = "tb_Order_ServiceCost", Track = "tb_Order_TrackingInfo";
    const string AdminSql = "select Id from LinkWinBase.dbo.tb_Auth_User where Id=@uid and IsAdmin=1 and IsActived=1 and IsDeleted=0";
    bool ConfiguredApprover => config.GetSection("SeaOrders:Approvers").Get<long[]>()?.Contains(user.UserId) == true;
    async Task<bool> CanApprove() =>
        ConfiguredApprover || (await db.Query(AdminSql,
            new { uid = user.UserId })).Count == 1;
    const string Kind = "select Id from dbo.tb_Base_Serv1Kind where Code='HY' and IsDeleted=0 and IsActived=1";

    public async Task<object> Options(CancellationToken ct = default)
    {
        var rows = await db.ReadBatchAsync(new { uid = user.UserId }, ct,
            ("approval", ConfiguredApprover ? "select 1 Id" : AdminSql),
            ("customers", "select Id,Code,NameCn from dbo.tb_Base_Customer where IsDeleted=0 and IsActived=1"),
            ("suppliers", "select Id,Code,NameCn from dbo.tb_Base_Supplier where IsDeleted=0 and IsActived=1"),
            ("ports", "select Id,Code,NameEn,NameCn from dbo.vw_Base_SuppCustPort where IsActived=1"),
            ("consignees", "select Id,Code,NameEn,Address,CustVatNo from dbo.tb_Base_Consignee where IsDeleted=0 and IsActived=1"),
            ("types", $"select Id,Code,NameCn from dbo.tb_Base_Serv2Type where ServKindId in ({Kind}) and IsDeleted=0 and IsActived=1"),
            ("products", $"""
                select p.Id,p.Code,p.NameCn,p.IsSale,p.IsActived,string_agg(i.Code,',') Parts
                from dbo.tb_Base_Serv3Name p
                left join dbo.tb_Base_Services s on s.ServNameId=p.Id and s.IsDeleted=0 and s.IsActived=1
                left join dbo.tb_Base_Serv4Item i on i.Id=s.ServItemId and i.IsDeleted=0 and i.IsActived=1
                where p.ServKindId in ({Kind}) and p.IsDeleted=0 group by p.Id,p.Code,p.NameCn,p.IsSale,p.IsActived
                """),
            ("fees", """
                select f.Id,f.NameCn,f.FeeUnitId,u.NameCN as FeeUnitName
                from dbo.tb_Finis_FeeItem f
                join dbo.tb_Finis_FeeUnit u on u.Id=f.FeeUnitId and u.IsDeleted=0 and u.IsActived=1
                where f.IsDeleted=0 and f.IsActived=1 order by f.SortIndex, f.Id
                """));
        return new
        {
            canApprove = rows["approval"].Count == 1,
            requiredDocuments = config.GetSection("SeaOrders:RequiredDocuments").Get<string[]>() ?? [],
            customers = rows["customers"], suppliers = rows["suppliers"], ports = rows["ports"],
            consignees = rows["consignees"], types = rows["types"], products = rows["products"], fees = rows["fees"]
        };
    }

    public async Task<object> Search(SeaSearch q, CancellationToken ct = default)
    {
        var tokens = (q.Numbers ?? "").Split([',', '，', '\r', '\n'], StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries).Distinct().ToArray();
        if (tokens.Length > 500) throw new BusinessException("每次最多查询 500 个编号");
        var args = new Row
        {
            ["status"] = q.Status,
            ["code"] = q.Code,
            ["take"] = Math.Clamp(q.Size, 1, 500),
            ["skip"] = Math.Max(0L, (long)q.Page - 1) * Math.Clamp(q.Size, 1, 500)
        };
        var filter = " where 1=1";
        foreach (var key in new[] { "CustomerId", "CustomsPortId", "ServTypeId", "ServNameId" })
            if (typeof(SeaSearch).GetProperty(key)!.GetValue(q) is long value)
            {
                filter += $" and o.{key}=@{key}";
                args[key] = value;
            }
        if (q.Start.HasValue) { filter += " and o.OrderDate>=@start"; args["start"] = q.Start.Value.Date; }
        if (q.End.HasValue) { filter += " and o.OrderDate<dateadd(day,1,@end)"; args["end"] = q.End.Value.Date; }
        var boxFilter = filter;
        if (tokens.Length > 0)
        {
            for (int i = 0; i < tokens.Length; i++) args["n" + i] = tokens[i];
            var numbers = string.Join(",", tokens.Select((_, i) => "@n" + i));
            var prefix = $" and (o.OrderNo in ({numbers}) or o.WaybillNo in ({numbers}) or ";
            filter += prefix + $"exists(select 1 from dbo.tb_OdrHy_Container c where c.OrderId=o.Id and c.IsDeleted=0 and c.ContainerNo in ({numbers})))";
            boxFilter += prefix + $"c.ContainerNo in ({numbers}))";
        }
        const string view = " from dbo.vw_Order_BaseInfoHy o";
        var orders = view + filter;
        var primarySql = "select o.Statusi Code,count(*) Qty" + orders + " group by o.Statusi";
        var selected = q.Status == null ? "" : " and o.Statusi=@status";
        orders += selected;
        var boxes = view + " join dbo.tb_OdrHy_Container c on c.OrderId=o.Id and c.IsDeleted=0" + boxFilter + selected + " and o.Statusi in (30,90) and c.Statusi<>0";
        var byBox = q.Scope is "container" or "history";
        var source = q.Scope switch
        {
            "container" => boxes + " and c.Statusi=@code",
            "history" when q.Code == 70 => boxes + " and c.SignedTime is not null",
            "history" when q.Code == 90 => boxes + " and c.ReturnedTime is not null",
            "order" => orders + " and o.Statusi in (30,90) and o.Status1=@code",
            null or "all" => orders,
            _ => throw new BusinessException("无效筛选")
        };
        var projection = byBox ? """
            c.Id,c.OrderId,c.Id ContainerId,c.ContainerNo,c.SizeType,c.Statusi ContainerStatus,c.UpdateTime,
            c.PickupDriver,c.PickupPlate,c.DeliveryDriver,c.DeliveryPlate,c.DeliveryAddress,
            c.LastReturnDay,c.SignedTime,c.ReturnedTime,c.CloseReason,
            o.Statusi OrderStatus,o.Status1 OrderStage,o.OrderNo,o.CustomerName,o.WaybillNo,
            coalesce(c.DeliverySupplierId,c.PickupSupplierId) SupplierId
            """ : """
            o.Id,o.Id OrderId,o.OrderNo,o.CustomerName,o.ServTypeName,o.ServName,o.WaybillNo,o.InvoiceNo,
            o.Vessel,o.VoyageNo,o.ETA,o.ReleasedCount,o.ContainerCount,o.SignedCount,o.PendingReturnCount,
            o.ReturnedPortCount,o.ClosedCount,o.Statusi OrderStatus,o.Status1 OrderStage,
            o.ConsigneeName,o.CustomsPortId,o.ArrivedAt,o.OrderDate,
            (select DeadlineAt from dbo.tb_Order_Waybill where OrderId=o.Id and IsDeleted=0) DeadlineAt,
            (select count(distinct DocType) from dbo.tb_Order_ServiceAttn where OrderId=o.Id and IsDeleted=0 and ContainerId is null and OssFileId is not null) DocumentCount
            """;
        var pageSql = "select " + projection + source + " order by o.Id desc" + (byBox ? ",c.Id" : "") +
            " offset @skip rows fetch next @take rows only";
        var rows = await db.ReadBatchAsync(args, ct,
            ("primary", primarySql),
            ("stages", "select o.Status1 Code,count(*) Qty" + orders + " and o.Statusi in (30,90) group by o.Status1"),
            ("counts", "select c.Statusi Code,count(*) Qty" + boxes + " group by c.Statusi"),
            ("history", "select count(c.SignedTime) Signed,count(c.ReturnedTime) Returned" + boxes),
            ("total", "select count_big(*) Qty" + source),
            ("items", pageSql));
        return new
        {
            primary = rows["primary"], stages = rows["stages"], counts = rows["counts"],
            history = rows["history"].Single(), total = rows["total"].Single().Number("Qty"), items = rows["items"]
        };
    }

    const string PartsSql = """
        select i.Id,i.Code,i.IsActived,i.IsDeleted,i.ServKindId,s.SortIndex
        from dbo.tb_Base_Services s join dbo.tb_Base_Serv4Item i on i.Id=s.ServItemId
        where s.ServNameId=@product and s.IsDeleted=0 and s.IsActived=1 order by s.SortIndex
        """;

    // The editor and command audit snapshots need the same business fields and version tokens.
    const string HeaderColumns = """
        b.Id,b.OrderNo,b.OrderDate,b.CustomerId,b.CustomerRefNo,b.ServKindId,b.ServTypeId,b.ServNameId,
        b.XsBjInfoId,b.SalesId,b.OperatorId,b.Statusi,b.Status1,b.ClosedAt,b.Remark,b.RowVer
        """;
    const string BillColumns = """
        OrderId,BookingNo,WaybillNo,CarrierId,Vessel,VoyageNo,OriginPortId,DestPortId,CustomsPortId,
        ETD,ETA,ArrivedAt,DischargedAt,ManifestConfirmedAt,SplitAt,ShipperName,ShipperAddress,
        ConsigneeId,ConsigneeName,ConsigneeAddress,VatNo,Packages,GrossWeight,Volume,ClearanceMode,
        BrokerId,MasarSeenAt,DeadlineAt,DeclarationNo,ExternalRefNo,SubmittedAt,AcceptedAt,FailureReason,Remark
        """;
    const string InvoiceColumns = """
        Id,OrderId,InvoiceNo,InvoiceDate,Exporter,BussType,TransType,DealDetails,Currency,TtlAmount,
        IsPaymentVoucher,Remark
        """;
    const string BoxColumns = """
        Id,OrderId,ContainerNo,SizeType,SealNo,Packages,GrossWeight,Volume,Statusi,ClosedAt,CloseReason,
        Remark,NeedInspection,InspectionNo,InspectionTime,InspectionResult,InspectionRemark,HoldTime,
        HoldReason,GuaranteeNo,ResolvedTime,Resolution,ReturnedPortTime,ReleasedAt,InstructedAt,
        PickupMode,CsReceiverId,DeliveryAddress,ReceiverName,ReceiverPhone,PickupSupplierId,
        PickupBookingNo,PickupAppointmentAt,PickupPlate,PickupDriver,PickupPhone,PickedUpAt,YardId,
        StorageInTime,StorageOutTime,StorageRemark,DeliverySupplierId,DeliveryBookingNo,
        DeliveryAppointmentAt,DeliveryPlate,DeliveryDriver,DeliveryPhone,DeliveryStartTime,
        DeliveryArrivedAt,SignedTime,SignedBy,SignedRemark,SignedUserId,SignedUserNic,NeedReturn,
        LastReturnDay,ReturnYardId,ReturnedTime,ReturnedRemark,ReturnSupplierId,ReturnBookingNo,
        ReturnAppointmentAt,ReturnPlate,ReturnDriver,ReturnPhone,RowVer,UpdateTime
        """;
    const string GoodsColumns = """
        Id,OrderId,InvoiceId,ContainerId,[LineNo],GoodsName,GoodsSpec,HsCode,OriginCountryId,CountryName,
        SaberNo,Unit,Quantity,Price,Amount,Currency,NWeight,GWeight,Measurement,Remark
        """;

    // Keep the header lock until all child result sets have been consumed.
    public Task<object> Detail(long id, CancellationToken ct = default) => db.RunTransactionAsync<object>(async () =>
    {
        const string templates = """
             join dbo.tb_Base_Services s on s.ServItemId=t.ServItemId
            where s.ServNameId=@product and s.IsDeleted=0 and s.IsActived=1 and isnull(t.IsDeleted,0)=0
            order by s.SortIndex,t.SortIndex
            """;
        var rows = await db.ReadBatchAsync(new { id }, ct,
            ("header", $"""
                select {HeaderColumns},v.CustomerName,v.ServName,v.ServTypeName,t.Code TypeCode
                from dbo.tb_Order_BaseInfo b with(holdlock) join dbo.vw_Order_BaseInfoHy v on v.Id=b.Id
                join dbo.tb_Base_Serv2Type t on t.Id=b.ServTypeId where b.Id=@id
                """),
            ("parts", $"""
                declare @product bigint = (select ServNameId from dbo.tb_Order_BaseInfo where Id=@id and IsDeleted=0);
                {PartsSql}
                """),
            ("bill", $"select {BillColumns} from dbo.{Bill} where OrderId=@id and IsDeleted=0"),
            ("invoice", $"select {InvoiceColumns} from dbo.{Invoice} where OrderId=@id and IsDeleted=0"),
            ("boxes", $"select {BoxColumns} from dbo.{Box} where OrderId=@id and IsDeleted=0 order by Id"),
            ("goods", $"select {GoodsColumns} from dbo.{Goods} where OrderId=@id and IsDeleted=0 order by [LineNo],Id"),
            ("files", $"""
                select Id,OrderId,ContainerId,InvoiceId,ServItemAttnId,DocType,OssFileId,IsRequired,NeAudit,
                    AuditResult,AuditorId,AuditTime,AuditMemo,VersionNo,Remark,CreatorNic,CreateTime
                from dbo.{Attachment} where OrderId=@id and IsDeleted=0 order by Id
                """),
            ("costs", $"""
                select Id,OrderId,ContainerId,ServItemCostId,Direction,FeeItemId,CustomerId,SupplierId,
                    XsBjItemId,CgBjItemId,Quantity,Unit,UnitPrice,Currency,TaxRate,Amount,Statusi,Remark
                from dbo.{Cost} where OrderId=@id and IsDeleted=0 order by Id
                """),
            ("events", $"""
                select Id,OrderId,ContainerId,EventCode,LegType,FromStatus,ToStatus,OccurredAt,OperatorId,
                    Source,Remark,CreatorNic,CreateTime
                from dbo.{Track} where OrderId=@id and IsDeleted=0 order by OccurredAt desc,Id desc
                """),
            ("documents", "select t.Id,t.FileNameCn,t.NeAudit,t.DirtType from dbo.tb_Base_Serv4ItemAttn t" + templates),
            ("fees", "select t.Id,t.FeeItemId,t.PayType,t.IsNecessary from dbo.tb_Base_Serv4ItemCost t" + templates));
        return new
        {
            header = rows["header"].SingleOrDefault() ?? throw new BusinessException("记录不存在或不属于本单"),
            parts = rows["parts"], bill = rows["bill"].SingleOrDefault(), invoice = rows["invoice"].SingleOrDefault(),
            boxes = rows["boxes"], goods = rows["goods"], files = rows["files"], costs = rows["costs"],
            events = rows["events"], documents = rows["documents"], fees = rows["fees"]
        };
    }, ct);
}
