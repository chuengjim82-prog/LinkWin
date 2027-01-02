namespace LinkWin.Repo.Bzss.Order;

public sealed partial class SeaRepository
{
    public Task<List<Row>> SettlementAccess(string module) => Query("""
        select f.CrudCode from LinkWinBase.dbo.tb_Auth_CrudInfo f
        join LinkWinBase.dbo.tb_Auth_AppsInfo a on a.Id=f.AppsId and a.AppsCode='BZSS' and a.IsDeleted=0
        join LinkWinBase.dbo.tb_Auth_CrudRoleCrud c on c.CrudInfoId=f.Id and c.IsDeleted=0
        join LinkWinBase.dbo.tb_Auth_CrudRole r on r.Id=c.CrudRoleId and r.AppsId=f.AppsId and r.IsDeleted=0 and r.IsActived=1
        join LinkWinBase.dbo.tb_Auth_CrudRoleUser u on u.CrudRoleId=r.Id and u.AuthUserId=@uid and u.IsDeleted=0
        where f.IsDeleted=0 and f.CrudCode like @module+'.%'
          and (u.BegDate is null or u.BegDate<=convert(date,getdate()))
          and (u.EndDate is null or u.EndDate>=convert(date,getdate()))
        """, new { module, uid = user.UserId });

    public Task<List<Row>> SettlementList(string side, string keyword, int status, int skip, int take) => Query("""
        select b.Id,b.OrderNo,b.OrderDate,w.WaybillNo,b.Status2i,p.NameLtId,p.NameLtCn,
            c.NameCn Customer,isnull(h.Statusi,1) Statusi,h.Id Revision,h.CreatorNic,h.CreateTime,
            (select v.Id,v.PartyId,v.Currency,v.Amount,v.Paid,
                case when @side='AR' then c.NameCn else s.NameLtCn end Party
             from dbo.tb_Finis_ConfirmBill v left join dbo.tb_Base_Supplier s on s.Id=v.PartyId
             where v.ConfirmationId=h.Id order by v.Id for json path) Bills,
            count(*) over() Total
        from dbo.tb_Order_BaseInfo b join dbo.tb_Base_Serv1Kind k on k.Id=b.ServKindId and k.Code='HY'
        join dbo.tb_Base_Customer c on c.Id=b.CustomerId
        join dbo.tb_Base_Serv3Name p on p.Id=b.ServNameId
        left join dbo.tb_Order_Waybill w on w.OrderId=b.Id and w.IsDeleted=0
        outer apply(select top 1 * from dbo.tb_Finis_Confirmation h where h.Side=@side and h.OrderId=b.Id order by h.Id desc) h
        where isnull(b.IsDeleted,0)=0 and (h.Id is not null or b.Status2i between 30 and 89
            or (b.Status2Id is null and b.Status1i in (30,90)))
            and (@status=0 or isnull(h.Statusi,1)=@status)
            and (@keyword='' or charindex(@keyword,b.OrderNo)>0 or charindex(@keyword,w.WaybillNo)>0
              or charindex(@keyword,c.NameCn)>0 or exists(select 1 from dbo.tb_Finis_ConfirmBill v
                left join dbo.tb_Base_Supplier s on s.Id=v.PartyId and @side='AP'
                where v.ConfirmationId=h.Id and (charindex(@keyword,s.NameLtCn)>0 or concat(@side,v.Id)=@keyword)))
        order by b.Id desc offset @skip rows fetch next @take rows only
        """, new { side, keyword, status, skip, take });

    public Task<List<Row>> SettlementHistory(string side, int id) => Query("""
        select Id,Statusi,Operation,Reason,CreatorId,CreatorNic,CreateTime,
          case when row_number() over(order by Id desc)=1 then InputJson end InputJson,
          case when row_number() over(order by Id desc)=1 then SnapshotJson end SnapshotJson
        from dbo.tb_Finis_Confirmation with(updlock,holdlock) where Side=@side and OrderId=@id order by Id desc
        """, new { side, id });

    public Task<List<Row>> SettlementProfit(int id) => Query("""
        with h as (select Id,Side,Statusi,row_number() over(partition by Side order by Id desc) rn
          from dbo.tb_Finis_Confirmation where OrderId=@id)
        select b.Currency,sum(iif(h.Side='AR',b.Amount,0)) Revenue,sum(iif(h.Side='AP',b.Amount,0)) Cost
        from h join dbo.tb_Finis_ConfirmBill b on b.ConfirmationId=h.Id
        where h.rn=1 and h.Statusi=3 and (select count(*) from h where rn=1 and Statusi=3)=2 group by b.Currency
        """, new { id });

    public Task<List<Row>> SettlementSuppliers() => Query("""
        select Id,NameLtId,NameLtCn from dbo.tb_Base_Supplier where IsActived=1 and IsDeleted=0 order by Id
        """);

    public Task<List<Row>> SettlementRules(string side, int order) => Query("""
        select x.Id,x.ServItemId,x.FeeItemId,i.NameLtCn ServiceName,f.NameLtCn FeeName,f.SuppType,
          isnull(r.Basis,'off') Basis,r.SupplierId,isnull(r.Id,0) Revision
        from dbo.tb_Finis_FeeItemX x with(holdlock)
        join dbo.tb_Base_Serv4Item i on i.Id=x.ServItemId and i.ServKindId=x.ServKindId and i.IsDeleted=0 and i.IsActived=1
        join dbo.tb_Finis_FeeItem f on f.Id=x.FeeItemId and f.IsDeleted=0 and f.IsActived=1
        outer apply(select top 1 * from dbo.tb_Finis_ChargeRule r with(holdlock)
          where r.Side=@side and r.FeeItemXId=x.Id order by r.Id desc) r
        where x.IsDeleted=0 and ((@side='AR' and f.IsSale=1) or (@side='AP' and f.IsBuy=1))
          and (@order=0 or exists(select 1 from dbo.tb_Order_BaseInfo b join dbo.tb_Base_Services s
            on s.ServNameId=b.ServNameId and s.ServItemId=x.ServItemId and s.IsActived=1 and s.IsDeleted=0
            where b.Id=@order and b.ServKindId=x.ServKindId and (x.IsCommon=1 or exists(
              select 1 from dbo.tb_Finis_FeeItemXs y where y.FeeItemXId=x.Id and y.ServTypeId=b.ServTypeId and y.IsDeleted=0))))
        order by x.Id
        """, new { side, order });

    public Task<Dictionary<string, List<Row>>> SettlementSources(string side, int id, CancellationToken ct) =>
        ReadBatchAsync(new { side, id }, ct,
        ("boxes", """
            select Id,ContainerNo,GrossWeight,Volume,StorageInTime,StorageOutTime,PickupSupplierId,DeliverySupplierId,
                ReturnSupplierId,PickedUpAt,SignedTime,ReturnedTime,NeedReturn,Status2i
            from dbo.tb_OdrHy_Container with(holdlock) where OrderId=@id and IsDeleted=0 order by Id
            """),
        ("costs", """
            select c.Id,c.ObjType,c.ObjectId,c.FeeItemId,c.PayFeeType,c.CostStatusi,c.Amount,c.Currency,c.SupplierId,
              f.NameLtCn FeeName,c.IsRequired from dbo.tb_Order_ServiceCost c with(holdlock)
              join dbo.tb_Finis_FeeItem f on f.Id=c.FeeItemId
              where c.OrderId=@id and c.IsDeleted=0 order by c.Id
            """),
        ("fees", """
            select distinct f.Id,f.NameLtId,f.NameLtCn,f.SuppType from dbo.tb_Finis_FeeItem f
            join dbo.tb_Finis_FeeItemX x on x.FeeItemId=f.Id and x.IsDeleted=0
            join dbo.tb_Order_BaseInfo b on b.Id=@id and b.ServKindId=x.ServKindId
            join dbo.tb_Base_Services s on s.ServNameId=b.ServNameId and s.ServItemId=x.ServItemId and s.IsDeleted=0 and s.IsActived=1
            where f.IsActived=1 and f.IsDeleted=0 and ((@side='AR' and f.IsSale=1) or (@side='AP' and f.IsBuy=1))
              and (x.IsCommon=1 or exists(select 1 from dbo.tb_Finis_FeeItemXs y
                  where y.FeeItemXId=x.Id and y.ServTypeId=b.ServTypeId and y.IsDeleted=0)) order by f.Id
            """),
        ("customer", """
            select c.Id,c.NameCn from dbo.tb_Base_Customer c join dbo.tb_Order_BaseInfo b on b.CustomerId=c.Id
            where b.Id=@id and c.IsActived=1 and c.IsDeleted=0
            """));

    public Task<List<Row>> SettlementQuotes(string side, int order)
    {
        var prefix = side == "AR" ? "Xs" : "Cg";
        var party = side == "AR" ? "CustomerId" : "SupplierId";
        var table = "dbo.tb_Fins" + prefix + "_Bj";
        var partyName = side == "AR" ? "select NameCn from dbo.tb_Base_Customer where Id=q.CustomerId" :
            "select NameLtCn from dbo.tb_Base_Supplier where Id=q.SupplierId";
        return Query($"""
            select q.Id,q.BjCode,q.BjName,q.SettType,q.BegDate,q.EndDate,q.Currency,q.{party} PartyId,({partyName}) Party,
              q.ServNameId,q.ServTypeId,d.Items,v.VersionCode, isnull(r.Id,0) Revision,
              cast(case when r.IsActive=1 and r.VersionCode=v.VersionCode then 1 else 0 end as bit) Active
            from {table}Info q with(holdlock)
            cross apply(select (select j.Id,j.FeeItemId,f.NameLtCn FeeName,j.Currency,j.Unit,j.WithTax,j.TaxRate,j.RecMethod,j.PriceMode,j.Price,
              (select t.Id,t.BegQty,t.EndQty,t.Price from {table}Item3Qty t with(holdlock)
               where t.{prefix}BjItemId=j.Id and t.{prefix}BjInfoId=q.Id and t.IsDeleted=0 order by t.Id for json path) Tiers,
              (select t.Id,t.DlvRouteId,t.CityStationId,t.Price,l.NameLtCn RouteName,s.NameLtCn StationName
               from {table}Item4Dlv t with(holdlock) join dbo.tb_Base_DlvRoute l on l.Id=t.DlvRouteId and l.IsActived=1 and l.IsDeleted=0
               left join dbo.tb_Base_CityStation s on s.Id=t.CityStationId and s.IsDeleted=0 and s.IsActived=1
               where t.{prefix}BjItemId=j.Id and t.{prefix}BjInfoId=q.Id and t.IsDeleted=0 and (t.CityStationId=0 or s.Id is not null)
               order by t.Id for json path) Routes
              from {table}Item j with(holdlock) join dbo.tb_Finis_FeeItem f on f.Id=j.FeeItemId and f.IsDeleted=0 and f.IsActived=1
              where j.{prefix}BjInfoId=q.Id and j.IsDeleted=0 order by j.Id for json path) Items) d
            cross apply(select convert(char(64),hashbytes('SHA2_256',concat(d.Items,
              (select q.* for json path,without_array_wrapper))),2) VersionCode) v
            outer apply(select top 1 * from dbo.tb_Finis_QuoteReview with(holdlock) where Side=@side and BjInfoId=q.Id order by Id desc) r
            where q.IsDeleted=0 and (@order=0 or (r.IsActive=1 and r.VersionCode=v.VersionCode and exists(
              select 1 from dbo.tb_Order_BaseInfo b where b.Id=@order and b.ServKindId=q.ServKindId
                and isnull(q.ServTypeId,0) in (0,b.ServTypeId) and isnull(q.ServNameId,0) in (0,b.ServNameId)
                and convert(date,b.OrderDate) between q.BegDate and q.EndDate
                {(side == "AR" ? "and q.CustomerId=b.CustomerId" : "")})))
            order by q.Id
            """, new { side, order });
    }
}
