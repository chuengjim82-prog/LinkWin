namespace LinkWin.Repo.Bzss.Order;

public sealed partial class SeaRepository
{
    // 仅系统生成且尚未办理的空白记录可随货柜一起移除。
    const string UnusedCost = """
        isnull(ServItemCostId,0)>0 and CostStatusi=0 and SupplierId=0 and Amount=0 and Currency=''
        and isnull(Remark,'')='' and UpdaterId is null
        """;

    public Task<List<Row>> CostRulesAsync(int product, int type) =>
        Query("""
            select r.Id ServItemCostId,isnull(r.ServStatusId,0) ServStatusId,r.FeeItemId,
                r.PayType PayFeeType,r.IsRequired,f.SuppType,isnull(st.ObjectType,1) ObjType
            from dbo.tb_Base_Serv3Name p
            join dbo.tb_Base_Serv4ItemCost r on r.ServKindId=p.ServKindId and r.IsDeleted=0
            join dbo.tb_Finis_FeeItem f on f.Id=r.FeeItemId and f.IsActived=1 and f.IsDeleted=0
            left join dbo.tb_Base_Serv6Status st on st.Id=r.ServStatusId and st.StatusLevel=2
                and st.IsDeleted=0 and st.IsActived=1 and st.ServKindId in (0,p.ServKindId)
                and st.ServTypeId in (0,@type) and st.ServItemId in (0,r.ServItemId)
            where p.Id=@product and p.IsDeleted=0 and p.IsActived=1
                and (isnull(r.ServStatusId,0)=0 or st.Id is not null)
                and (r.ServItemId=0 or exists (
                    select 1 from dbo.tb_Base_Services s
                    join dbo.tb_Base_Serv4Item i on i.Id=s.ServItemId and i.ServKindId=p.ServKindId
                        and i.IsActived=1 and i.IsDeleted=0
                    where s.ServNameId=p.Id and s.ServItemId=r.ServItemId and s.IsActived=1 and s.IsDeleted=0))
            order by r.SortIndex,r.Id
            """, new { product, type });

    // 订单可能先于货柜创建。空数组表示建单时没有配置，缺少快照表示历史订单。
    public async Task<string?> SavedCostRulesAsync(int id) =>
        (await Query("""
            select top (1) json_query(AfterJson,'$.CostRules') Rules
            from dbo.tb_Order_TrackingInfo
            where OrderId=@id and ContainerId is null and Source='BZSS' and IsDeleted=0
              and EventCode in ('create','edit','saveOrder','confirm') and json_query(AfterJson,'$.CostRules') is not null
            order by Id desc
            """, new { id })).SingleOrDefault()?.Text("Rules");

    // 调用方持有订单更新锁。产品变更仅替换自动生成的空白费用，不触碰手工费用。
    public async Task<bool> GenerateCostsAsync(int id, string rules, bool replace) =>
        (await One($"""
            if @replace=1
            begin
                if exists(select 1 from dbo.tb_Order_ServiceCost with(updlock)
                    where OrderId=@id and IsDeleted=0 and ServItemCostId>0 and not ({UnusedCost}))
                begin
                    select 0 Ok;
                    return;
                end;
                update dbo.tb_Order_ServiceCost set IsDeleted=1,DeleterId=@uid,DeleterNic=@nick,DeleteTime=sysutcdatetime()
                where OrderId=@id and IsDeleted=0 and {UnusedCost};
            end;
            insert dbo.tb_Order_ServiceCost
              (OrderId,ObjType,ObjectId,ServItemCostId,ServStatusId,FeeItemId,CostStatusi,PayFeeType,
               IsRequired,SuppType,SupplierId,Currency,Amount,IsDeleted,CreatorId,CreatorNic,CreateTime)
            select @id,r.ObjType,o.ObjectId,r.ServItemCostId,r.ServStatusId,r.FeeItemId,0,r.PayFeeType,
                   r.IsRequired,r.SuppType,0,'',0,0,@uid,@nick,sysutcdatetime()
            from openjson(@rules) with (ServItemCostId int,ServStatusId int,FeeItemId int,PayFeeType tinyint,
                IsRequired bit,SuppType varchar(50),ObjType tinyint) r
            join (select 1 ObjType,@id ObjectId union all
                  select 2,Id from dbo.tb_OdrHy_Container where OrderId=@id and IsDeleted=0) o on o.ObjType=r.ObjType
            where not exists (select 1 from dbo.tb_Order_ServiceCost c
                where c.OrderId=@id and c.ObjType=r.ObjType and c.ObjectId=o.ObjectId
                  and c.ServItemCostId=r.ServItemCostId and c.IsDeleted=0);
            select 1 Ok;
            """, new { id, rules, replace, uid = user.UserId, nick = user.UserNic })).Number("Ok") == 1;

    public async Task RemoveUnusedCostsAsync(int id, int box)
    {
        await Query($"""
            update dbo.tb_Order_ServiceCost set IsDeleted=1,DeleterId=@uid,DeleterNic=@nick,DeleteTime=sysutcdatetime()
            where OrderId=@id and ObjType=2 and ObjectId=@box and IsDeleted=0 and {UnusedCost}
            """, new { id, box, uid = user.UserId, nick = user.UserNic });
    }

    public Task<List<Row>> LockPaymentAsync(int id, int cost) =>
        Query("""
            select top 1 Id,Statusi from dbo.tb_Order_PaymentApply with(updlock)
            where OrderId=@id and ServiceCostId=@cost and IsDeleted=0 order by Id desc
            """, new { id, cost });

    public Task<Row> LockCostAsync(int id, int item) =>
        One("""
            select Id,ObjType,ObjectId,FeeItemId,ServStatusId,PayFeeType,CostStatusi,SuppType,SupplierId,Currency,Amount,Remark
            from dbo.tb_Order_ServiceCost with(updlock) where OrderId=@id and Id=@item and IsDeleted=0
            """, new { id, item });

    public async Task<string> FeeSupplierTypeAsync(int fee) =>
        (await One("select SuppType from dbo.tb_Finis_FeeItem where Id=@fee and IsActived=1 and IsDeleted=0",
            new { fee })).Text("SuppType");

    public async Task<bool> IsCostSupplierAsync(int supplier, string category) =>
        (await Query("""
            select top (1) s.Id from dbo.tb_Base_Supplier s with(holdlock)
            join dbo.tb_Base_SuppType t with(holdlock) on t.SupplierId=s.Id and t.IsActived=1 and t.IsDeleted=0
            where s.Id=@supplier and s.IsActived=1 and s.IsDeleted=0 and t.SuppType=@category
            """, new { supplier, category })).Count > 0;

    public Task<List<Row>> OutstandingCostsAsync(int id, int? box, int stage, int finalStage, bool completing) =>
        Query("""
            select c.FeeItemId,f.NameLtId,f.NameLtCn from dbo.tb_Order_ServiceCost c
            left join dbo.tb_Finis_FeeItem f on f.Id=c.FeeItemId
            where c.OrderId=@id and c.IsDeleted=0 and c.IsRequired=1 and c.CostStatusi<>3
              and ((c.ObjType=1 and c.ObjectId=@id and ((@completing=1 and c.ServStatusId in (0,@finalStage))
                     or @box is null and c.ServStatusId=@stage))
                or (c.ObjType=2 and c.ObjectId=@box and (c.ServStatusId=@stage or c.ServStatusId=@finalStage)))
            """, new { id, box, stage, finalStage, completing });
}
