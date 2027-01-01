using LinkWin.Core.Dtos;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Jobs;

public sealed partial class JobRepository
{
    public async Task<object> Page(string kind, string? keyword, int page, int size, CancellationToken ct)
    {
        var (table, fields, filter, sort) = kind switch
        {
            "jobs" => ("tb_Jobs_BgService", """
                JobName name,IsActived active,IntervalSeconds seconds,BatchSize batch,TimeoutSeconds timeout,
                NextRunAt nextAt,IsRunning running,WorkerId worker,StartedAt started,HeartbeatAt heartbeat,
                LeaseUntil lease,LastResulti result,LastMessage message,LastStartedAt lastStart,LastFinishedAt finished,
                FailCount failures,RowVer version
                """, "IsDeleted=0 and (JobName like @q or JobCode like @q or EnvCode like @q)", "SortIndex,Id"),
            "runs" => ("tb_Logs_JobRun", "WorkerId worker,StartedAt started,FinishedAt finished,Resulti result,Processed processed,Succeeded succeeded,Failed failures,Message message",
                "JobCode like @q or EnvCode like @q or convert(varchar(36),RunId) like @q", "Id desc"),
            "masar" => ("tb_Logs_OrderMasar", "OrderId orderId,WaybillNo bill,TriggerType triggerType,UserId userId,DurationMs duration,HttpStatus httpStatus,ResultCode outcome,MasarSeenAt seen,ApplyResult applied,CreateTime started,RequestId requestId",
                "WaybillNo like @q or convert(varchar(36),RunId) like @q or convert(varchar(12),OrderId) like @q or ResultCode like @q", "Id desc"),
            _ => throw new BusinessException("未知任务类别")
        };
        size = Math.Clamp(size, 1, 100);
        var rows = await Sql(kind == "jobs" ? DbKeys.Base : DbKeys.Logs, $"""
            select Id id,EnvCode env,JobCode code,RunId runId,{fields},count(*) over() total
            from dbo.{table} where {filter} order by {sort} offset @skip rows fetch next @size rows only
            """, new { q = "%" + keyword?.Trim() + "%", skip = (long)Math.Max(0, page - 1) * size, size }, ct);
        return new { items = rows, total = rows.FirstOrDefault()?.GetValueOrDefault("total") ?? 0 };
    }

    public async Task<bool> Change(int id, byte[] version, bool active, int seconds, int batch, int timeout, bool now,
        ICurrentUser user, CancellationToken ct)
    {
        var change = now ? "NextRunAt=sysutcdatetime()" : """
            IsActived=@active,IntervalSeconds=@seconds,BatchSize=@batch,TimeoutSeconds=@timeout,
            NextRunAt=case when @active=0 or IsRunning=1 then null when IsActived=0 then sysutcdatetime() else NextRunAt end
            """;
        var condition = now ? " and IsRunning=0 and IsActived=1" : "";
        return (await Sql(DbKeys.Base, $"""
            update dbo.tb_Jobs_BgService set {change},UpdaterId=@uid,UpdaterNic=@nic,UpdateTime=sysutcdatetime()
            output inserted.Id where Id=@id and RowVer=@version and IsDeleted=0{condition}
            """, new { id, version, active, seconds, batch, timeout, uid = user.UserId, nic = user.UserNic }, ct)).Count == 1;
    }
}
