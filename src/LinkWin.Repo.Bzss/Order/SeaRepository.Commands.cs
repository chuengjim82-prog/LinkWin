using static LinkWin.Repo.Bzss.Order.SeaTables;

namespace LinkWin.Repo.Bzss.Order;

public sealed partial class SeaRepository
{
    public Task<Row> ReadProductAsync(long product, long type, long customer) =>
        One($"""
            select k.Id,t.Code,c.SaleManId,c.MercherId from dbo.tb_Base_Serv1Kind k
            join dbo.tb_Base_Serv2Type t on t.ServKindId=k.Id and t.IsActived=1 and t.IsDeleted=0
            join dbo.tb_Base_Serv3Name p with(holdlock) on p.ServKindId=k.Id and p.IsSale=1 and p.IsActived=1 and p.IsDeleted=0
            join dbo.tb_Base_Customer c on c.Id=@customer and c.IsDeleted=0 and c.IsActived=1
            where k.Id in ({Kind}) and p.Id=@product and t.Id=@type
            """, new { product, type, customer });

    public Task<List<Row>> ReadPartsAsync(long product) =>
        Query(PartsSql, new { product });

    public Task<List<Row>> FindOrderAsync(string no) =>
        Query("select Id from dbo.tb_Order_BaseInfo with(updlock,holdlock) where OrderNo=@no and CreatorId=@uid", new { no, uid = user.UserId });

    public Task<Row> LockOrderAsync(long id) =>
        One($"""
            select {HeaderColumns},t.Code TypeCode from dbo.tb_Order_BaseInfo b with(updlock,holdlock)
            join dbo.tb_Base_Serv1Kind k on k.Id=b.ServKindId and k.Code='HY'
            join dbo.tb_Base_Serv2Type t on t.Id=b.ServTypeId where b.Id=@id and b.IsDeleted=0
            """, new { id });

    public Task<List<Row>> ReadPriorActionsAsync(long id, string request) =>
        Query("select EventCode,ContainerId from dbo.tb_Order_TrackingInfo where OrderId=@id and Source='BZSS' and RequestId=@request", new { id, request });

    public Task<List<Row>> ReadBillAsync(long id) =>
        Query($"select {BillColumns},IsDeleted from dbo.tb_Order_Waybill where OrderId=@id and IsDeleted=0", new { id });

    public Task<List<Row>> LockContainersAsync(long id) =>
        Query($"select {BoxColumns},IsDeleted from dbo.tb_OdrHy_Container with(updlock) where OrderId=@id and IsDeleted=0", new { id });

    public Task<List<Row>> ReadInvoiceAsync(long id) =>
        Query($"select {InvoiceColumns},IsDeleted from dbo.tb_Order_Invoice where OrderId=@id and IsDeleted=0", new { id });

    public Task<Row> ReadGoodsItemAsync(long id, long? item) =>
        One($"select {GoodsColumns},IsDeleted from dbo.{Goods} where Id=@item and OrderId=@id and IsDeleted=0", new { id, item });

    public async Task<bool> HasOtherCurrencyAsync(long id, string? currency) =>
        (await Query("select top 1 Id from dbo.tb_OdrHy_GoodsInfo where OrderId=@id and IsDeleted=0 and Currency<>@currency", new { id, currency })).Count != 0;

    public async Task<bool> HasContainerReferencesAsync(long? cid) =>
        (await Query("""
            select Id from dbo.tb_OdrHy_GoodsInfo where ContainerId=@cid and IsDeleted=0
            union all select Id from dbo.tb_Order_ServiceAttn where ContainerId=@cid and IsDeleted=0
            union all select Id from dbo.tb_Order_ServiceCost where ContainerId=@cid and IsDeleted=0
            """, new { cid })).Count != 0;

    public Task RequireAttachmentAsync(long id, long file) =>
        One("""
            select Id from LinkWinFile.dbo.vw_File_FormFile where Id=@file and OwnerId=@id and OwnerKey='sea-order'
            and AreaName='bzss' and AppName='LinkWin' and isnull(IsDeleted,0)=0
            """, new { id, file });

    public Task<List<Row>> FindTemplateAsync(long product, string doc) =>
        Query("""
            select top 1 a.Id,a.NeAudit from dbo.tb_Base_Serv4ItemAttn a join dbo.tb_Base_Services s on s.ServItemId=a.ServItemId
            where s.ServNameId=@product and s.IsDeleted=0 and s.IsActived=1 and isnull(a.IsDeleted,0)=0 and a.FileNameCn=@doc
            """, new { product, doc });

    public async Task<int> NextDocumentVersionAsync(long id, string doc, long cid) =>
        Convert.ToInt32((await One("select count(*)+1 V from dbo.tb_Order_ServiceAttn where OrderId=@id and DocType=@doc and isnull(ContainerId,0)=@cid", new { id, doc, cid }))["V"]);

    public Task ReviewDocumentsAsync(long id, int result, string reason) =>
        Query("""
            update dbo.tb_Order_ServiceAttn set AuditResult=@result,AuditorId=@uid,AuditTime=sysutcdatetime(),AuditMemo=@reason
            where OrderId=@id and IsDeleted=0 and NeAudit=1 and ContainerId is null and AuditTime is null
            """, new { id, result, reason, uid = user.UserId });

    public Task LinkInvoiceAsync(long id, long invoice) =>
        Query("""
            update dbo.tb_OdrHy_GoodsInfo set InvoiceId=@invoice where OrderId=@id and IsDeleted=0 and InvoiceId is null;
            update dbo.tb_Order_ServiceAttn set InvoiceId=@invoice where OrderId=@id and IsDeleted=0 and InvoiceId is null
                and DocType in (N'发票',N'商业发票')
            """, new { id, invoice });

    public async Task<bool> HasProofAsync(long id, long box, string doc) =>
        (await Query("""
            select top 1 a.Id from dbo.tb_Order_ServiceAttn a join LinkWinFile.dbo.vw_File_FormFile f on f.Id=a.OssFileId
            where a.OrderId=@id and isnull(a.ContainerId,0)=@box and a.DocType=@doc and a.IsDeleted=0
            and f.OwnerKey='sea-order' and f.OwnerId=@id and isnull(f.IsDeleted,0)=0
            """, new { id, box, doc })).Count != 0;

    public Task<List<Row>> LockGoodsAsync(long id) =>
        Query($"select {GoodsColumns},IsDeleted from dbo.tb_OdrHy_GoodsInfo with(updlock) where OrderId=@id and IsDeleted=0", new { id });

    public async Task<bool> HasContainerServicesAsync(long cid) =>
        (await Query("""
            select Id from dbo.tb_Order_ServiceAttn where ContainerId=@cid and IsDeleted=0
            union all select Id from dbo.tb_Order_ServiceCost where ContainerId=@cid and IsDeleted=0
            """, new { cid })).Count != 0;

    public async Task<bool> HasOrphanedGoodsAsync(long id) =>
        (await Query("""
            select top 1 g.Id from dbo.tb_OdrHy_GoodsInfo g
            left join dbo.tb_OdrHy_Container c on c.OrderId=g.OrderId and c.Id=g.ContainerId and c.IsDeleted=0
            where g.OrderId=@id and g.IsDeleted=0 and g.ContainerId is not null and c.Id is null
            """, new { id })).Count != 0;

    public async Task<bool> HasInvalidCurrencyAsync(long id, string? currency) =>
        (await Query("""
            select top 1 Id from dbo.tb_OdrHy_GoodsInfo where OrderId=@id and IsDeleted=0
            and (Currency is null or Currency<>@currency)
            """, new { id, currency })).Count != 0;
}
