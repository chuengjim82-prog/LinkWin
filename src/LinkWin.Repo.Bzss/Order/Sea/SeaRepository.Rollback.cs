using Microsoft.Data.SqlClient;

namespace LinkWin.Repo.Bzss.Order;

public sealed partial class SeaRepository
{
    string RollbackAdminSql
    {
        get
        {
            var catalog = new SqlConnectionStringBuilder(config["Db:Base"] ?? "").InitialCatalog;
            using var builder = new SqlCommandBuilder();
            var auth = builder.QuoteIdentifier(string.IsNullOrEmpty(catalog) ? "LinkWinBase" : catalog);
            return $"""
                select u.Id from {auth}.dbo.tb_Auth_User u
                where u.Id=@uid and u.IsDeleted=0 and u.IsActived=1 and (u.IsAdmin=1 or exists (
                    select 1 from {auth}.dbo.tb_Auth_AppsUser au
                    join {auth}.dbo.tb_Auth_AppsInfo a on a.Id=au.AppsId and a.AppsCode='BZSS' and a.IsDeleted=0
                    where au.UserId=u.Id and au.IsDeleted=0 and au.IsAdmin=1
                    and (au.BegDate is null or au.BegDate<=convert(date,getdate()))
                    and (au.EndDate is null or au.EndDate>=convert(date,getdate()))))
                """;
        }
    }

    public async Task<bool> CanRollbackAsync() =>
        (await Query(RollbackAdminSql, new { uid = user.UserId })).Count == 1;

    // 同一次申报或货柜推进可写多条轨迹。按请求整体撤销，保留原始轨迹。
    public Task<List<Row>> LastTransitionAsync(int id) =>
        Query("""
            with events as (
                select Id,RequestId,EventCode,ContainerId,FromStatus,ToStatus,
                    case when isjson(BeforeJson)=1 then BeforeJson end OldData,
                    case when isjson(AfterJson)=1 then AfterJson end NewData
                from dbo.tb_Order_TrackingInfo where OrderId=@id and Source='BZSS'
            ), latest as (
                select top (1) e.RequestId from events e
                where e.EventCode in ('confirm','passDocs','masar','declare','advanceY','advanceN','cancel')
                  and e.FromStatus<>e.ToStatus and not exists (
                    select 1 from events r where r.EventCode='rollback' and r.ContainerId is null
                    and json_value(r.NewData,'$.UndoRequestId')=e.RequestId)
                order by e.Id desc
            )
            select e.RequestId,EventCode,ContainerId,FromStatus,ToStatus,
                try_convert(int,json_value(OldData,'$.Status2Id')) PrevId,
                try_convert(int,json_value(NewData,'$.Status2Id')) NextId
            from events e join latest l on l.RequestId=e.RequestId
            where EventCode in ('confirm','passDocs','masar','declare','advanceY','advanceN','cancel','activate')
            order by e.Id desc
            """, new { id });
}
