using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Order;
using static LinkWin.Repo.Bzss.Order.SeaTables;

namespace LinkWin.Repo.Bzss.Order;

public sealed partial class SeaRepository
{
    // 附件表只存订单。上传事件的 AfterJson.Id 是 SaveRow 记录的附件主键。
    const string AttachmentSource = """
        dbo.tb_Order_ServiceAttn a
        outer apply (
            select top 1 tr.ContainerId from dbo.tb_Order_TrackingInfo tr
            where tr.OrderId=a.OrderId and tr.EventCode='file' and tr.Source='BZSS' and tr.IsDeleted=0
              and try_convert(int,json_value(tr.AfterJson,'$.Id'))=a.Id
            order by tr.Id desc
        ) scope
        """;

    const string AttachmentWithTemplate = $"""
        {AttachmentSource}
        left join dbo.tb_Base_Serv5Attn t on t.Id=a.ServAttnId and t.AttnType=a.AttnType
        left join dbo.tb_Base_Serv6Status st on st.Id=a.ServStatusId
        """;
    const string AttachmentSelect = $"""
        select a.Id,a.OrderId,scope.ContainerId,a.ServItemAttnId,a.ServAttnId,a.ServStatusId,a.IsApplicable,
            st.ObjectType AttachmentObject,st.Statusi AttachmentStage,a.AttnType,t.NameLtId,t.NameLtCn,a.IsNeedful,a.NeAudit,a.NeExtract,
            CASE WHEN a.IsApplicable=1 AND t.IsDeleted=0 AND t.IsActived=1 AND t.NeExtract=1 THEN t.OcrAction END OcrAction,
            a.IsExtract,a.IsAudit,a.IsQuoted,a.FormFileId,a.FileNameO,a.FileNameN,a.IsUpload,a.UploadTime,
            a.AuditResult,a.AuditerId,a.AuditTime,a.AuditMemo,a.Remark,a.CreatorNic,a.CreateTime
        from {AttachmentWithTemplate}
        where a.OrderId=@id and isnull(a.IsDeleted,0)=0
        """;

    const string AdminSql = "select Id from LinkWinBase.dbo.tb_Auth_User where Id=@uid and IsAdmin=1 and IsActived=1 and IsDeleted=0";
    const string Kind = "select Id from dbo.tb_Base_Serv1Kind where Code='HY' and IsDeleted=0 and IsActived=1";
    const string PartsSql = """
        select i.Id,i.Code,i.IsActived,i.IsDeleted,i.ServKindId,s.SortIndex
        from dbo.tb_Base_Services s join dbo.tb_Base_Serv4Item i on i.Id=s.ServItemId
        where s.ServNameId=@product and s.IsDeleted=0 and s.IsActived=1 order by s.SortIndex
        """;

    // The editor and command audit snapshots need the same business fields and version tokens.
    const string HeaderColumns = """
        b.Id,b.OrderNo,b.OrderDate,b.CustomerId,b.ServKindId,b.ServTypeId,b.ServNameId,
        b.CustAgentId,b.DeclarationNo,b.ClearanceTime,b.DeclareDocNo,b.BookingNo,
        b.TransAgentId,b.TransAgentDept,b.NeedDelivery,
        b.XsBjInfoId,b.SaleManId,b.OperatorId,b.Status1Id,b.Status1i,b.Status2Id,isnull(b.Status2i,0) Status2i,b.ClosedAt,b.Remark,b.RowVer
        """;
    const string BillColumns = """
        Id,OrderId,WaybillNo,CarrierId,Vessel,VoyageNo,OriginPortName,DestPortName,CustomsPortId,CustomsId,
        ETA,ArrivedAt,DischargedAt,SplitAt,ShipperName,
        ConsigneeId,BrokerAuthCode,ConsigneeName,Packages,GrossWeight,Volume,ClearanceMode,
        BrokerId,MasarSeenAt,DeadlineAt,MasarCheckAt,MasarNextAt,MasarCheckMsg,MasarCandidateAt,MasarSource,MasarCheckCount,MasarFailCount,DeclarationNo,ExternalRefNo,SubmittedAt,AcceptedAt,FailureReason,Remark
        """;
    const string InvoiceColumns = """
        Id,OrderId,InvoiceNo,InvoiceDate,ExporterName,Currency,TtlAmount,
        Remark
        """;
    const string BoxColumns = """
        Id,OrderId,ContainerNo,SizeType,SealNo,Packages,GrossWeight,Volume,Status2Id,Status2i,ClosedAt,CloseReason,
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
    public async Task<bool> IsAdminAsync() =>
        (await Query(AdminSql, new { uid = user.UserId })).Count == 1;

    public async Task<string[]> BrokerCodesAsync(int consigneeId, int custPortId, CancellationToken ct = default)
    {
        var rows = await ReadBatchAsync(new { consigneeId, custPortId }, ct, ("codes", """
            SELECT DISTINCT LTRIM(RTRIM(n.AuthzNo)) AS AuthzNo
            FROM dbo.tb_Base_ConsigneeNo n
            JOIN dbo.tb_Base_Consignee c ON c.Id=n.ConsigneeId AND c.IsDeleted=0 AND c.IsActived=1
            JOIN dbo.tb_Base_CustPort p ON p.Id=n.CustPortId AND p.IsActived=1 AND p.IsDeleted=0
            WHERE n.ConsigneeId=@consigneeId AND n.CustPortId=@custPortId
              AND n.IsDeleted=0 AND n.IsActived=1 AND n.AuthzNo<>''
            ORDER BY AuthzNo
            """));
        return rows["codes"].Select(x => x.Text("AuthzNo")).ToArray();
    }

    public Task<Dictionary<string, List<Row>>> OptionsAsync(bool configuredApprover, CancellationToken ct) =>
        ReadBatchAsync(new { uid = user.UserId }, ct,
            ("rollback", RollbackAdminSql),
            ("approval", configuredApprover ? "select 1 Id" : AdminSql),
            ("customers", "select Id,Code,NameCn from dbo.tb_Base_Customer where IsDeleted=0 and IsActived=1"),
            ("custAgents", "select Id,Code,NameLtId from dbo.vw_Base_SuppCustAgent order by Code,Id"),
            ("customs", "select distinct Id,Code,NameLtId from dbo.vw_Base_SuppCustoms order by Code,Id"),
            ("carriers", "select Id,Code,NameLtId from dbo.vw_Base_SuppShipping order by Code,Id"),
            ("suppliers", "select Id,Code,NameLtId,NameLtCn,SuppType from dbo.vw_Base_Supplier"),
            ("ports", "select Id,Code,NameLtId,NameLtCn,Num from dbo.tb_Base_CustPort where IsActived=1 and IsDeleted=0 order by SortIndex,Id"),
            ("consignees", "select Id,Code,NameEn from dbo.tb_Base_Consignee where IsDeleted=0 and IsActived=1"),
            ("types", $"select Id,Code,DetailType,NameLtId,NameLtCn from dbo.tb_Base_Serv2Type where ServKindId in ({Kind}) and IsDeleted=0 and IsActived=1"),
            ("statuses", $"""
                select d.Id,d.ParentId,(select p.Statusi from dbo.tb_Base_Serv6Status p where p.Id=d.ParentId and p.IsDeleted=0) ParentStatus,
                       d.NxStatusiY,d.NxStatusiN,d.CanCancel,d.StatusLevel,d.ObjectType,d.Statusi,d.Statuss Code,d.NameLtId,d.NameLtCn,d.DisColor,
                       d.ServTypeId,d.ServItemId,d.IsActived,d.IsVisibled,d.IsFinished,i.Code Parts
                from dbo.tb_Base_Serv6Status d
                left join dbo.tb_Base_Serv4Item i on i.Id=d.ServItemId and i.ServKindId in ({Kind})
                    and i.IsDeleted=0 and i.IsActived=1
                where d.IsDeleted=0 and (d.ServKindId=0 or d.ServKindId in ({Kind}))
                  and d.StatusLevel in (1,2) and d.ObjectType in (1,2) and d.Statusi is not null
                order by d.StatusLevel,d.SortIndex,d.Id
                """),
            ("products", $"""
                select p.Id,p.Code,p.NameLtId,p.NameLtCn,p.IsSale,p.IsActived,string_agg(i.Code,',') Parts,
                       string_agg(convert(varchar(11),i.Id),',') PartIds
                from dbo.tb_Base_Serv3Name p
                left join dbo.tb_Base_Services s on s.ServNameId=p.Id and s.IsDeleted=0 and s.IsActived=1
                left join dbo.tb_Base_Serv4Item i on i.Id=s.ServItemId and i.IsDeleted=0 and i.IsActived=1
                where p.ServKindId in ({Kind}) and p.IsDeleted=0 group by p.Id,p.Code,p.NameLtId,p.NameLtCn,p.IsSale,p.IsActived
                """),
            ("fees", """
                select f.Id,f.SuppType,f.FeeUnitId,f.NameLtId as ItemLtId,f.NameLtCn as ItemLtCn,u.NameLtId,u.NameLtCn
                from dbo.tb_Finis_FeeItem f
                join dbo.tb_Finis_FeeUnit u on u.Id=f.FeeUnitId and u.IsDeleted=0 and u.IsActived=1
                where f.IsDeleted=0 and f.IsActived=1 order by f.SortIndex, f.Id
                """));

    public Task<Dictionary<string, List<Row>>> SearchAsync(SeaSearch q, string[] numbers, string[] containerNumbers, CancellationToken ct)
    {
        var args = new Row
        {
            ["status"] = q.Status,
            ["code"] = q.Code,
            ["take"] = Math.Clamp(q.Size, 1, 500),
            ["skip"] = Math.Max(0L, (long)q.Page - 1) * Math.Clamp(q.Size, 1, 500)
        };
        var filter = " where 1=1";
        foreach (var key in new[] { "CustomerId", "CustomsPortId", "ServTypeId", "ServNameId" })
            if (typeof(SeaSearch).GetProperty(key)!.GetValue(q) is { } value)
            {
                filter += $" and o.{key}=@{key}";
                args[key] = value;
            }
        if (q.Start.HasValue) { filter += " and o.OrderDate>=@start"; args["start"] = q.Start.Value.Date; }
        if (q.End.HasValue) { filter += " and o.OrderDate<dateadd(day,1,@end)"; args["end"] = q.End.Value.Date; }
        string Parameters(string prefix, string[] values)
        {
            for (var i = 0; i < values.Length; i++) args[prefix + i] = values[i];
            return string.Join(",", values.Select((_, i) => "@" + prefix + i));
        }
        if (numbers.Length > 0)
        {
            var ids = Parameters("n", numbers);
            filter += $" and (o.OrderNo in ({ids}) or o.WaybillNo in ({ids}))";
        }
        var boxFilter = filter;
        if (containerNumbers.Length > 0)
        {
            // 订单只计一次，货柜待办和明细只匹配输入的柜号。
            var ids = Parameters("box", containerNumbers);
            filter += $" and exists(select 1 from dbo.tb_OdrHy_Container c where c.OrderId=o.Id and c.IsDeleted=0 and c.ContainerNo in ({ids}))";
            boxFilter += $" and c.ContainerNo in ({ids})";
        }
        // Group technical workflow states for navigation, retaining raw values for commands.
        const string view = """
             from dbo.vw_Order_BaseInfoHy o
             cross apply (values (
                case when o.Status1i=40 then 99 else o.Status1i end,
                case when o.Status1i in (1,2,3,4,8,9) then o.Status2i
                     when o.Status1i=10 then 0 when o.Status1i=20 then 10
                     when o.Status1i=40 then 99
                     when o.Status1i in (90,99) then o.Status1i
                     when o.Status1i=30 and o.Status2i in (20,30) then o.Status2i
                     when o.Status1i=30 and o.Status2i=40 then 30 end
             )) nav(Management,Stage)
            """;
        var orders = view + filter;
        var primarySql = "select nav.Management Code,count(*) Qty" + orders + " group by nav.Management";
        var selected = q.Status == null ? "" : " and nav.Management=@status";
        orders += selected;
        const string boxJoin = """
             join dbo.tb_OdrHy_Container c on c.OrderId=o.Id and c.IsDeleted=0
             cross apply (values (case
                when o.Status1i in (4,8) and c.Status2i>0 then c.Status2i
                when o.Status1i=90 and c.ReturnedTime is not null then 90
                when o.Status1i=90 and c.SignedTime is not null then 70
                when o.Status1i=30 and c.ClosedAt is null then
                  case when c.Status2i in (20,25) then 20 when c.Status2i in (30,40,50) then 30
                       when c.Status2i in (55,60) then c.Status2i end
             end)) boxnav(Stage)
            """;
        var boxes = view + boxJoin + boxFilter + selected + " and boxnav.Stage is not null";
        var byBox = q.Scope == "container";
        var source = q.Scope switch
        {
            "container" => boxes + " and boxnav.Stage=@code",
            "order" => orders + " and nav.Stage=@code",
            null or "all" => orders,
            _ => throw new BusinessException("无效筛选")
        };
        var projection = byBox ? """
            c.Id,c.OrderId,c.Id ContainerId,c.ContainerNo,c.SizeType,c.Status2Id ContainerStatusId,c.Status2i ContainerStatus,c.UpdateTime,
            c.PickupDriver,c.PickupPlate,c.DeliveryDriver,c.DeliveryPlate,c.DeliveryAddress,
            c.LastReturnDay,c.SignedTime,c.ReturnedTime,c.CloseReason,
            o.ServTypeId,o.Status1Id,o.Status1i OrderStatus,o.Status2Id,o.Status2i OrderStage,o.OrderNo,o.CustomerName,o.WaybillNo,
            coalesce(c.DeliverySupplierId,c.PickupSupplierId) SupplierId
            """ : $"""
            o.Id,o.Id OrderId,o.OrderNo,o.CustomerName,o.ServTypeNameLtId,o.ServTypeNameLtCn,o.ServNameLtId,o.ServNameLtCn,o.WaybillNo,o.InvoiceNo,
            o.Vessel,o.VoyageNo,o.ETA,o.ReleasedCount,o.ContainerCount,o.SignedCount,o.PendingReturnCount,
            o.ReturnedPortCount,o.ClosedCount,o.ServTypeId,o.Status1Id,o.Status1i OrderStatus,o.Status2Id,o.Status2i OrderStage,
            o.ConsigneeName,o.CustomsPortId,o.ArrivedAt,o.OrderDate,
            (select DeadlineAt from dbo.tb_Order_Waybill where OrderId=o.Id and IsDeleted=0) DeadlineAt,
            (select count(distinct a.AttnType) from {AttachmentSource} where a.OrderId=o.Id and isnull(a.IsDeleted,0)=0
                and a.IsApplicable=1 and scope.ContainerId is null and a.IsUpload=1 and a.FormFileId>0) DocumentCount
            """;
        // 与视图中的客户名称一致，历史订单也保留已停用或软删除客户的编码。
        var pageSql = "select (select cust.Code from dbo.tb_Base_Customer cust where cust.Id=o.CustomerId) CustomerCode," +
            projection + source + " order by o.Id desc" + (byBox ? ",c.Id" : "") +
            " offset @skip rows fetch next @take rows only";
        return ReadBatchAsync(args, ct,
            ("primary", primarySql),
            ("stages", "select nav.Stage Code,count(*) Qty" + orders + " and nav.Stage is not null group by nav.Stage"),
            ("counts", "select boxnav.Stage Code,count(*) Qty" + boxes + " group by boxnav.Stage"),
            ("total", "select count_big(*) Qty" + source),
            ("items", pageSql));
    }

    public Task<Dictionary<string, List<Row>>> DetailAsync(int id, CancellationToken ct)
    {
        var finance = FinanceEnabled
            ? "CAST(CASE WHEN EXISTS (SELECT 1 FROM LinkWinFmis.dbo.tb_Fins_OrderCompany WHERE OrderId=@id) THEN 1 ELSE 0 END AS bit)"
            : "CAST(0 AS bit)";
        return ReadBatchAsync(new { id }, ct,
            ("header", $"""
                select {HeaderColumns},{finance} FinanceEnabled,v.CustomerName,v.ServNameLtId,v.ServNameLtCn,v.ServTypeNameLtId,v.ServTypeNameLtCn,t.Code TypeCode,isnull(t.DetailType,3) DetailType
                from dbo.tb_Order_BaseInfo b with(holdlock) join dbo.vw_Order_BaseInfoHy v on v.Id=b.Id
                left join dbo.tb_Base_Serv2Type t on t.Id=b.ServTypeId where b.Id=@id
                """),
            ("parts", $"""
                declare @product int = (select ServNameId from dbo.tb_Order_BaseInfo where Id=@id and isnull(IsDeleted,0)=0);
                {PartsSql}
                """),
            ("bill", $"select {BillColumns},(select Code from dbo.vw_Base_SuppShipping where Id=w.CarrierId) CarrierCode from dbo.{Bill} w where OrderId=@id and IsDeleted=0"),
            ("invoice", $"select {InvoiceColumns} from dbo.{Invoice} where OrderId=@id and IsDeleted=0"),
            ("boxes", $"select {BoxColumns} from dbo.{Box} where OrderId=@id and IsDeleted=0 order by Id"),
            ("goods", $"select {GoodsColumns} from dbo.{Goods} where OrderId=@id and IsDeleted=0 order by [LineNo],Id"),
            ("files", AttachmentSelect + " order by a.Id"),
            ("costs", $"""
                select c.Id,c.OrderId,c.ObjType,c.ObjectId,isnull(c.ServItemCostId,0) ServItemCostId,c.ServStatusId,
                    c.FeeItemId,c.CostStatusi,c.PayFeeType,c.IsRequired,c.SuppType,c.SupplierId,c.Currency,
                    c.Amount,c.Remark,f.NameLtId FeeLtId,f.NameLtCn FeeLtCn,s.NameLtId SupplierLtId,s.NameLtCn SupplierLtCn,st.NameLtId StageLtId,st.NameLtCn StageLtCn,
                    s.Code SupplierCode,c.UpdaterNic,c.UpdateTime,c.CanDiscard,ret.ReturnReason,
                    p.ApplyNo,p.PayMethod,p.SadadNo,p.InvoiceFileId,p.InvoiceFileName,p.ApplyTime,p.CreatorNic ApplyUserName
                from (select *,convert(bit,case when {UnusedCost} then 1 else 0 end) CanDiscard
                      from dbo.{Cost} where OrderId=@id and IsDeleted=0) c
                left join dbo.tb_Finis_FeeItem f on f.Id=c.FeeItemId
                left join dbo.tb_Base_Supplier s on s.Id=c.SupplierId
                left join dbo.tb_Base_Serv6Status st on st.Id=c.ServStatusId
                outer apply (select top 1 a.ApplyNo,a.PayMethod,a.SadadNo,a.InvoiceFileId,a.InvoiceFileName,a.ApplyTime,a.CreatorNic
                    from dbo.{PaymentApply} a where a.ServiceCostId=c.Id and a.OrderId=c.OrderId and a.IsDeleted=0 order by a.Id desc) p
                outer apply (select top 1 e.Remark ReturnReason from dbo.tb_Order_TrackingInfo e
                    where c.CostStatusi=4 and e.OrderId=c.OrderId and e.EventCode='feeReturn' and e.IsDeleted=0
                    and try_convert(int,json_value(e.AfterJson,'$.Id'))=c.Id order by e.Id desc) ret
                order by c.ObjType,c.ObjectId,c.Id
                """),
            ("events", $"""
                select Id,OrderId,ContainerId,EventCode,LegType,FromStatus,ToStatus,OccurredAt,OperatorId,
                    Source,Remark,CreatorNic,CreateTime
                from dbo.{Track} where OrderId=@id and IsDeleted=0 order by OccurredAt desc,Id desc
                """));
    }
}
