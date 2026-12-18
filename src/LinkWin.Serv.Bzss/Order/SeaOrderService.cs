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
    async Task<bool> CanApprove() =>
        config.GetSection("SeaOrders:Approvers").Get<long[]>()?.Contains(user.UserId) == true ||
        (await db.Query("select Id from LinkWinBase.dbo.tb_Auth_User where Id=@uid and IsAdmin=1 and IsActived=1 and IsDeleted=0",
            new { uid = user.UserId })).Count == 1;
    const string Kind = "select Id from dbo.tb_Base_Serv1Kind where Code='HY' and IsDeleted=0 and IsActived=1";

    public Task<object> Options() => db.Run<object>(async () => new
    {
        canApprove = await CanApprove(),
        requiredDocuments = config.GetSection("SeaOrders:RequiredDocuments").Get<string[]>() ?? [],
        customers = await db.Query("select Id,Code,NameCn from dbo.tb_Base_Customer where IsDeleted=0 and IsActived=1"),
        suppliers = await db.Query("select Id,Code,NameCn from dbo.tb_Base_Supplier where IsDeleted=0 and IsActived=1"),
        ports = await db.Query("select Id,Code,NameEn,NameCn from dbo.vw_Base_SuppCustPort where IsActived=1"),
        consignees = await db.Query("select Id,Code,NameEn,Address,CustVatNo from dbo.tb_Base_Consignee where IsDeleted=0 and IsActived=1"),
        types = await db.Query($"select Id,Code,NameCn from dbo.tb_Base_Serv2Type where ServKindId in ({Kind}) and IsDeleted=0 and IsActived=1"),
        products = await db.Query($"""
            select p.Id,p.Code,p.NameCn,p.IsSale,p.IsActived,string_agg(i.Code,',') Parts
            from dbo.tb_Base_Serv3Name p
            left join dbo.tb_Base_Services s on s.ServNameId=p.Id and s.IsDeleted=0 and s.IsActived=1
            left join dbo.tb_Base_Serv4Item i on i.Id=s.ServItemId and i.IsDeleted=0 and i.IsActived=1
            where p.ServKindId in ({Kind}) and p.IsDeleted=0 group by p.Id,p.Code,p.NameCn,p.IsSale,p.IsActived
            """),
        fees = await db.Query("""
            select f.Id,f.NameCn,f.FeeUnitId,u.NameCN as FeeUnitName
            from dbo.tb_Finis_FeeItem f
            join dbo.tb_Finis_FeeUnit u on u.Id=f.FeeUnitId and u.IsDeleted=0 and u.IsActived=1
            where f.IsDeleted=0 and f.IsActived=1 order by f.SortIndex, f.Id
            """)
    });

    public Task<object> Search(SeaSearch q) => db.Run<object>(async () =>
    {
        var tokens = (q.Numbers ?? "").Split([',', '，', '\r', '\n'], StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries).Distinct().ToArray();
        if (tokens.Length > 500) throw new BusinessException("每次最多查询 500 个编号");
        var args = new Row
        {
            ["status"] = q.Status,
            ["code"] = q.Code,
            ["take"] = Math.Clamp(q.Size, 1, 500),
            ["skip"] = (long)Math.Max(0, q.Page - 1) * Math.Clamp(q.Size, 1, 500)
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
        var primary = await db.Query("select o.Statusi Code,count(*) Qty" + orders + " group by o.Statusi", args);
        var selected = q.Status == null ? "" : " and o.Statusi=@status";
        orders += selected;
        var boxes = view + " join dbo.tb_OdrHy_Container c on c.OrderId=o.Id and c.IsDeleted=0" + boxFilter + selected + " and o.Statusi in (30,90) and c.Statusi<>0";
        var stages = await db.Query("select o.Status1 Code,count(*) Qty" + orders + " and o.Statusi in (30,90) group by o.Status1", args);
        var counts = await db.Query("select c.Statusi Code,count(*) Qty" + boxes + " group by c.Statusi", args);
        var history = await db.One("select count(c.SignedTime) Signed,count(c.ReturnedTime) Returned" + boxes, args);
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
        var total = (await db.One("select count(*) Qty" + source, args)).Number("Qty");
        var projection = byBox ? """
            c.*, c.Id ContainerId,c.Statusi ContainerStatus,o.Statusi OrderStatus,o.Status1 OrderStage,
            o.OrderNo,o.CustomerName,o.WaybillNo,o.ServName,o.CustomsPortId,o.ServTypeName,
            coalesce(c.DeliverySupplierId,c.PickupSupplierId) SupplierId
            """ : """
            o.*,o.Id OrderId,o.Statusi OrderStatus,o.Status1 OrderStage,
            (select DeadlineAt from dbo.tb_Order_Waybill where OrderId=o.Id and IsDeleted=0) DeadlineAt,
            (select count(distinct DocType) from dbo.tb_Order_ServiceAttn where OrderId=o.Id and IsDeleted=0 and ContainerId is null and OssFileId is not null) DocumentCount
            """;
        var items = await db.Query("select " + projection + source + " order by o.Id desc" + (byBox ? ",c.Id" : "") + " offset @skip rows fetch next @take rows only", args);
        return new { primary, stages, counts, history, total, items };
    });

    const string PartsSql = """
        select i.Id,i.Code,i.IsActived,i.IsDeleted,i.ServKindId,s.SortIndex
        from dbo.tb_Base_Services s join dbo.tb_Base_Serv4Item i on i.Id=s.ServItemId
        where s.ServNameId=@product and s.IsDeleted=0 and s.IsActived=1 order by s.SortIndex
        """;

    public Task<object> Detail(long id) => db.Run<object>(async () =>
    {
        var header = await db.One("""
            select b.*,v.CustomerName,v.ServName,v.ServTypeName,t.Code TypeCode
            from dbo.tb_Order_BaseInfo b with(holdlock) join dbo.vw_Order_BaseInfoHy v on v.Id=b.Id
            join dbo.tb_Base_Serv2Type t on t.Id=b.ServTypeId where b.Id=@id
            """, new { id });
        var product = header.Number("ServNameId");
        Task<List<Row>> Read(string table, string sort = "Id") =>
            db.Query($"select * from dbo.{table} where OrderId=@id and IsDeleted=0 order by {sort}", new { id });
        const string templates = " join dbo.tb_Base_Services s on s.ServItemId=t.ServItemId where s.ServNameId=@product and s.IsDeleted=0 and s.IsActived=1 and isnull(t.IsDeleted,0)=0 order by s.SortIndex,t.SortIndex";
        return new
        {
            header,
            parts = await db.Query(PartsSql, new { product }),
            bill = (await Read(Bill, "OrderId")).SingleOrDefault(),
            invoice = (await Read(Invoice)).SingleOrDefault(),
            boxes = await Read(Box),
            goods = await Read(Goods, "[LineNo],Id"),
            files = await Read(Attachment),
            costs = await Read(Cost),
            events = await Read(Track, "OccurredAt desc,Id desc"),
            documents = await db.Query("select t.Id,t.FileNameCn,t.NeAudit,t.DirtType from dbo.tb_Base_Serv4ItemAttn t" + templates, new { product }),
            fees = await db.Query("select t.Id,t.FeeItemId,t.PayType,t.IsNecessary from dbo.tb_Base_Serv4ItemCost t" + templates, new { product })
        };
    });
}
