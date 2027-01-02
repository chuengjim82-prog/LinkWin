using static LinkWin.Repo.Bzss.Order.SeaTables;

namespace LinkWin.Repo.Bzss.Order;

public sealed partial class SeaRepository
{
    public Task<Row> ReadProductAsync(int product, int type, int customer) =>
        One($"""
            select k.Id,t.Code,isnull(t.DetailType,3) DetailType,c.SaleManId,c.MercherId from dbo.tb_Base_Serv1Kind k
            left join dbo.tb_Base_Serv2Type t with(holdlock) on t.Id=@type and t.ServKindId=k.Id and t.IsActived=1 and t.IsDeleted=0
            left join dbo.tb_Base_Serv3Name p with(holdlock) on p.Id=@product and p.ServKindId=k.Id and p.IsSale=1 and p.IsActived=1 and p.IsDeleted=0
            left join dbo.tb_Base_Customer c on c.Id=@customer and c.IsDeleted=0 and c.IsActived=1
            where k.Id in ({Kind}) and (@product=0 or p.Id is not null)
              and (@type=0 or t.Id is not null) and (@customer=0 or c.Id is not null)
            """, new { product, type, customer });

    public Task<List<Row>> ReadPartsAsync(int product) =>
        Query(PartsSql, new { product });

    public async Task<bool> IsCustAgentAsync(int id) =>
        (await Query("select Id from dbo.vw_Base_SuppCustAgent where Id=@id", new { id })).Count == 1;

    public async Task<bool> IsCustomsAsync(int id) =>
        (await Query("select top (1) Id from dbo.vw_Base_SuppCustoms where Id=@id", new { id })).Count == 1;

    public async Task<bool> IsCarrierAsync(int id) =>
        (await Query("select Id from dbo.vw_Base_SuppShipping where Id=@id", new { id })).Count == 1;

    // 按当前数据库代码页校验 varchar，防止截断或字符被替换为问号。
    public async Task<bool> FitsVarcharAsync(string name, int bytes) =>
        (await Query("""
            SELECT 1 AS Fits WHERE DATALENGTH(CONVERT(varchar(max),@name))<=@bytes
              AND CONVERT(nvarchar(max),CONVERT(varchar(max),@name)) COLLATE Latin1_General_100_BIN2=@name
            """, new { name, bytes })).Count == 1;

    public async Task<bool> IsConsigneeAsync(int id) =>
        (await Query("select Id from dbo.tb_Base_Consignee where Id=@id and IsDeleted=0 and IsActived=1", new { id })).Count == 1;

    public async Task<int?> FindCreatedOrderAsync(Guid requestId)
    {
        // 同一次创建请求串行取号，锁随订单事务释放。
        var rows = await Query("""
            declare @result int;
            exec @result = sys.sp_getapplock @Resource=@resource, @LockMode='Exclusive',
                @LockOwner='Transaction', @LockTimeout=15000;
            if @result < 0 throw 50001, 'Cannot acquire sea order creation lock', 1;
            select OrderId from dbo.tb_Order_TrackingInfo
            where Source='BZSS' and EventCode='create' and ContainerId is null
                and OperatorId=@uid and RequestId=@request
            """, new { resource = $"SeaOrder:create:{user.UserId}:{requestId}", uid = user.UserId, request = requestId.ToString() });
        return rows.SingleOrDefault()?.Number("OrderId");
    }

    public Task<List<Row>> ReadFlowAsync(int kind, int type, int product) =>
        Query("""
            select d.Id,d.ParentId,d.StatusLevel,d.Statusi,d.Statuss,d.ObjectType,d.NxStatusiY,d.NxStatusiN,
                d.IsFinished,d.CanCancel,d.ServTypeId,d.IsActived,
                case when d.ServItemId=0 or exists(
                    select 1 from dbo.tb_Base_Services s
                    join dbo.tb_Base_Serv4Item i on i.Id=s.ServItemId and i.IsDeleted=0 and i.IsActived=1
                    where s.ServItemId=d.ServItemId and s.ServNameId=@product and s.IsDeleted=0 and s.IsActived=1
                      and i.ServKindId=@kind and d.StatusLevel=2)
                  then 1 else 0 end Applicable
            from dbo.tb_Base_Serv6Status d with(holdlock)
            where d.ServKindId in (0,@kind) and d.ServTypeId in (0,@type) and d.IsDeleted=0
            order by d.ServKindId desc,d.ServTypeId desc
            """, new { kind, type, product });

    public Task<Row> LockOrderAsync(int id) =>
        One($"""
            select {HeaderColumns},t.Code TypeCode,isnull(t.DetailType,3) DetailType from dbo.tb_Order_BaseInfo b with(updlock,holdlock)
            join dbo.tb_Base_Serv1Kind k on k.Id=b.ServKindId and k.Code='HY'
            left join dbo.tb_Base_Serv2Type t on t.Id=b.ServTypeId where b.Id=@id and isnull(b.IsDeleted,0)=0
            """, new { id });

    public Task<List<Row>> ReadPriorActionsAsync(int id, string request) =>
        Query("select EventCode,ContainerId from dbo.tb_Order_TrackingInfo where OrderId=@id and Source='BZSS' and RequestId=@request", new { id, request });

    public Task<List<Row>> ReadBillAsync(int id) =>
        Query($"select {BillColumns},IsDeleted from dbo.tb_Order_Waybill where OrderId=@id and IsDeleted=0", new { id });

    public Task<List<Row>> LockContainersAsync(int id) =>
        Query($"select {BoxColumns},IsDeleted from dbo.tb_OdrHy_Container with(updlock) where OrderId=@id and IsDeleted=0", new { id });

    public Task<List<Row>> ReadInvoiceAsync(int id) =>
        Query($"select {InvoiceColumns},IsDeleted from dbo.tb_Order_Invoice where OrderId=@id and IsDeleted=0", new { id });

    public Task<Row> ReadGoodsItemAsync(int id, int? item) =>
        One($"select {GoodsColumns},IsDeleted from dbo.{Goods} where Id=@item and OrderId=@id and IsDeleted=0", new { id, item });

    public Task<Row> ReadReviewDetailsAsync(int id) =>
        One($"""
            select case when exists(select 1 from dbo.{Box} where OrderId=@id and IsDeleted=0) then 1 else 0 end HasBox,
                   case when exists(select 1 from dbo.{Goods} where OrderId=@id and IsDeleted=0) then 1 else 0 end HasGoods,
                   case when exists(select 1 from dbo.{Box} where OrderId=@id and IsDeleted=0 and nullif(trim(ContainerNo),'') is null) then 1 else 0 end MissingContainerNo,
                   case when exists(select 1 from dbo.{Goods} where OrderId=@id and IsDeleted=0 and nullif(trim(GoodsName),'') is null) then 1 else 0 end MissingGoodsName,
                   case when exists(select 1 from dbo.{Goods} where OrderId=@id and IsDeleted=0 and nullif(trim(Currency),'') is null) then 1 else 0 end MissingCurrency
            """, new { id });

    public async Task<bool> HasOtherCurrencyAsync(int id, string? currency) =>
        (await Query("select top 1 Id from dbo.tb_OdrHy_GoodsInfo where OrderId=@id and IsDeleted=0 and Currency<>@currency", new { id, currency })).Count != 0;

    public async Task<bool> HasContainerReferencesAsync(int? cid) =>
        (await Query($"""
            select Id from dbo.tb_OdrHy_GoodsInfo where ContainerId=@cid and IsDeleted=0
            union all {ContainerServicesSql}
            """, new { cid })).Count != 0;

    private const string OrderFileScope = """
        f.OwnerId=@id and f.AppName='BZSS' and f.AreaName='Order' and f.OwnerKey='OdrHy' and isnull(f.IsDeleted,0)=0
        """;

    public Task<Row> RequireAttachmentAsync(int id, int file) =>
        One($"""
            select f.Id,f.FileNameO,f.FileNameN from LinkWinFile.dbo.vw_File_FormFile f
            where f.Id=@file and {OrderFileScope}
            """, new { id, file });

    // 先按子类、基础服务选择适用范围。相同范围显式配置不同状态时，各阶段独立生成。
    public async Task SyncAttachmentsAsync(int id, int product, int type)
    {
        var result = await One("""
            declare @templates table (Id int primary key,ServAttnId int,ServStatusId int,AttnType varchar(100),
                IsNeedful bit, NeAudit bit, NeExtract bit, SortIndex int, ServiceIndex int);
            ;with candidates as (
                select r.Id,r.ServAttnId,r.ServStatusId,d.AttnType,r.IsNeedful,r.NeAudit,d.NeExtract,
                    r.SortIndex,isnull(s.ServiceIndex,0) ServiceIndex,
                    dense_rank() over(partition by r.ServAttnId order by
                        case when r.ServTypeId=0 then 1 else 0 end,
                        case when r.ServItemId=0 then 1 else 0 end) priority
                from dbo.tb_Base_Serv3Name p
                join dbo.tb_Base_Serv4ItemAttn r on r.ServKindId=p.ServKindId and r.ServTypeId in (0,@type) and isnull(r.IsDeleted,0)=0
                join dbo.tb_Base_Serv5Attn d on d.Id=r.ServAttnId and d.ServKindId in (0,p.ServKindId) and d.IsDeleted=0 and d.IsActived=1
                outer apply (
                    select min(s.SortIndex) ServiceIndex,count(*) Matches from dbo.tb_Base_Services s
                    join dbo.tb_Base_Serv4Item i on i.Id=s.ServItemId and i.IsDeleted=0 and i.IsActived=1
                    where s.ServNameId=p.Id and s.IsDeleted=0 and s.IsActived=1
                      and i.ServKindId=p.ServKindId and i.Id=r.ServItemId
                ) s
                where p.Id=@product and (r.ServItemId=0 or s.Matches>0)
            ), selected as (
                select *,row_number() over(partition by ServAttnId,ServStatusId
                    order by IsNeedful desc,NeAudit desc,ServiceIndex,Id) seq
                from candidates where priority=1
            )
            insert @templates
            select Id,ServAttnId,ServStatusId,AttnType,IsNeedful,NeAudit,NeExtract,SortIndex,ServiceIndex
            from selected where seq=1;
            if exists(select 1 from @templates where datalength(AttnType)>50)
            begin
                select 0 Valid;
                return;
            end;
            -- 切换范围后保留历史文件及其原始审核结果，只移除未使用的占位行。
            update a set IsApplicable=0
            from dbo.tb_Order_ServiceAttn a
            where a.OrderId=@id and isnull(a.IsDeleted,0)=0 and a.IsApplicable=1
              and not exists(select 1 from @templates t where t.Id=a.ServItemAttnId and t.ServAttnId=a.ServAttnId
                  and isnull(t.ServStatusId,0)=isnull(a.ServStatusId,0));
            update a set IsDeleted=1,DeleterId=@uid,DeleterNic=@nick,DeleteTime=sysutcdatetime()
            from dbo.tb_Order_ServiceAttn a
            where a.OrderId=@id and isnull(a.IsDeleted,0)=0 and a.IsApplicable=0
              and isnull(a.IsUpload,0)=0 and a.IsQuoted=0 and a.FormFileId=0;
            update a set IsApplicable=1
            from dbo.tb_Order_ServiceAttn a join @templates t on t.Id=a.ServItemAttnId and t.ServAttnId=a.ServAttnId
                and isnull(t.ServStatusId,0)=isnull(a.ServStatusId,0)
            where a.OrderId=@id and isnull(a.IsDeleted,0)=0 and a.IsApplicable=0;
            insert dbo.tb_Order_ServiceAttn
                (OrderId,ServItemAttnId,ServAttnId,ServStatusId,AttnType,IsNeedful,NeAudit,NeExtract,IsExtract,IsAudit,IsQuoted,
                 FormFileId,IsUpload,IsDeleted,CreatorId,CreatorNic,CreateTime)
            select @id,t.Id,t.ServAttnId,t.ServStatusId,t.AttnType,t.IsNeedful,t.NeAudit,t.NeExtract,0,0,0,0,0,0,@uid,@nick,sysutcdatetime()
            from @templates t
            where not exists(select 1 from dbo.tb_Order_ServiceAttn a
                where a.OrderId=@id and a.ServItemAttnId=t.Id and a.IsApplicable=1 and isnull(a.IsDeleted,0)=0)
            order by t.ServiceIndex,t.SortIndex,t.Id;
            select 1 Valid;
            """, new { id, product, type, uid = user.UserId, nick = user.UserNic });
        if (result.Number("Valid") == 0)
            throw new LinkWin.Core.Dtos.BusinessException("服务附件类型超过 50 字节，请检查产品服务附件配置");
    }

    public Task<Row> ReadAttachmentAsync(int id, int attachmentId) =>
        One(AttachmentSelect + " and a.Id=@attachmentId", new { id, attachmentId });

    public async Task<List<Row>> MissingRequiredDocumentsAsync(int id, int statusId = 0, int boxId = 0, bool includeReview = true, bool reviewing = false)
    {
        // 同一模板可有多次补传。按模板 ID 核对，不能用同名的其他资料代替。
        var required = await Query($"""
            select a.ServItemAttnId,a.AttnType,t.NameLtId,t.NameLtCn,
                case when isnull(scope.ContainerId,0)=@boxId and a.IsUpload=1 and a.FormFileId>0 and (a.IsAudit=0 or a.AuditResult=1)
                     and (@includeReview=1 or a.NeAudit=0 or (a.IsAudit=1 and a.AuditResult=1))
                     then a.FormFileId end FileId
            from {AttachmentWithTemplate}
            where a.OrderId=@id and isnull(a.IsDeleted,0)=0 and a.IsApplicable=1 and a.IsNeedful=1
              and (a.ServStatusId=@statusId or (@includeReview=1 and scope.ContainerId is null and a.NeAudit=1 and
                    (a.ServStatusId is null or (@reviewing=1 and st.Statusi=10 and st.ObjectType=1))))
            order by a.Id
            """, new { id, statusId, boxId, includeReview, reviewing });
        var valid = new HashSet<int>();
        if (required.Any(row => row.Number("FileId") > 0))
        {
            var files = await Query($"""
                select f.Id from LinkWinFile.dbo.vw_File_FormFile f
                where {OrderFileScope}
                """, new { id });
            valid.UnionWith(files.Select(row => row.Number("Id")));
        }
        return required.GroupBy(row => row.Number("ServItemAttnId"))
            .Where(group => !group.Any(row => valid.Contains(row.Number("FileId"))))
            .Select(group => group.First()).ToList();
    }

    const string ReviewScope = """
        a.OrderId=@id and isnull(a.IsDeleted,0)=0 and a.IsApplicable=1 and a.NeAudit=1
        and (a.ServStatusId is null or (st.Statusi in (10,20) and st.ObjectType=1))
        and a.IsUpload=1 and a.FormFileId>0 and scope.ContainerId is null
        """;

    public async Task<bool> HasReturnedDocumentsAsync(int id) =>
        (await Query($"""
            select top (1) a.Id from {AttachmentWithTemplate}
            where {ReviewScope} and a.IsAudit=1 and a.AuditResult=2
            """, new { id })).Count > 0;

    public Task ReviewDocumentsAsync(int id, int result, string reason) =>
        Query($"""
            update a set IsAudit=1,AuditResult=@result,AuditerId=@uid,AuditTime=sysutcdatetime(),AuditMemo=@reason
            from {AttachmentWithTemplate}
            where {ReviewScope} and a.IsAudit=0
            """, new { id, result, reason, uid = user.UserId });

    public Task LinkInvoiceAsync(int id, int invoice) =>
        Query("""
            update dbo.tb_OdrHy_GoodsInfo set InvoiceId=@invoice where OrderId=@id and IsDeleted=0 and InvoiceId is null
            """, new { id, invoice });

    public async Task<bool> HasUnstagedDeclarationAsync(int id) =>
        (await Query("""
            select top 1 Id from dbo.tb_Order_ServiceAttn
            where OrderId=@id and isnull(IsDeleted,0)=0 and IsApplicable=1 and ServStatusId is null
              and AttnType=N'报关单' and IsNeedful=1
            """, new { id })).Count > 0;

    public async Task<bool> HasProofAsync(int id, int box, string doc) =>
        (await Query($"""
            select top 1 a.Id from {AttachmentSource}
            join LinkWinFile.dbo.vw_File_FormFile f on f.Id=a.FormFileId
            where a.OrderId=@id and isnull(scope.ContainerId,0)=@box and a.AttnType=@doc and a.IsApplicable=1
            and isnull(a.IsDeleted,0)=0 and a.IsUpload=1 and a.FormFileId>0
            and {OrderFileScope}
            """, new { id, box, doc })).Count != 0;

    public Task<List<Row>> LockGoodsAsync(int id) =>
        Query($"select {GoodsColumns},IsDeleted from dbo.tb_OdrHy_GoodsInfo with(updlock) where OrderId=@id and IsDeleted=0", new { id });

    const string ContainerServicesSql = $"""
        select a.Id from {AttachmentSource} where scope.ContainerId=@cid and isnull(a.IsDeleted,0)=0
        union all select Id from dbo.tb_Order_ServiceCost
        where ObjType=2 and ObjectId=@cid and IsDeleted=0 and not ({UnusedCost})
        """;

    public async Task<bool> HasContainerServicesAsync(int cid) =>
        (await Query(ContainerServicesSql, new { cid })).Count != 0;

    public async Task<bool> HasOrphanedGoodsAsync(int id) =>
        (await Query("""
            select top 1 g.Id from dbo.tb_OdrHy_GoodsInfo g
            left join dbo.tb_OdrHy_Container c on c.OrderId=g.OrderId and c.Id=g.ContainerId and c.IsDeleted=0
            where g.OrderId=@id and g.IsDeleted=0 and g.ContainerId is not null and c.Id is null
            """, new { id })).Count != 0;
}
