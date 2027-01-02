using LinkWin.Repository;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;

namespace LinkWin.Repo.Base.Jobs;

public sealed partial class JobRepository(IConfiguration config)
{
    async Task<List<Dictionary<string, object?>>> Sql(string key, string sql, object? args, CancellationToken ct)
    {
        await using var db = new SqlConnection(DatabaseServiceCollectionExtensions.ResolveConnection(config, key, DbKeys.Base));
        await db.OpenAsync(ct);
        await using var command = new SqlCommand(sql, db);
        if (args is Dictionary<string, object?> values)
        {
            foreach (var (name, value) in values) command.Parameters.AddWithValue("@" + name, value ?? DBNull.Value);
        }
        else if (args != null)
        {
            foreach (var property in args.GetType().GetProperties())
                command.Parameters.AddWithValue("@" + property.Name, property.GetValue(args) ?? DBNull.Value);
        }
        await using var reader = await command.ExecuteReaderAsync(ct);
        List<Dictionary<string, object?>> rows = [];
        while (await reader.ReadAsync(ct))
        {
            var row = new Dictionary<string, object?>();
            for (var i = 0; i < reader.FieldCount; i++) row[reader.GetName(i)] = reader.IsDBNull(i) ? null : reader.GetValue(i);
            rows.Add(row);
        }
        return rows;
    }

    public Task DeliverMessages(CancellationToken ct) =>
        Sql(DbKeys.Bzss, "exec dbo.usp_Order_DeliverMasar", new { }, ct);

    public Task Sync(string env, string code, string name, CancellationToken ct) =>
        Sql(DbKeys.Base, """
            insert dbo.tb_Jobs_BgService(EnvCode,JobCode,JobName)
            select @env,@code,@name where not exists(select 1 from dbo.tb_Jobs_BgService with(updlock,holdlock)
                where EnvCode=@env and JobCode=@code and IsDeleted=0)
            """, new { env, code, name }, ct);

    const string Release = """
        update dbo.tb_Jobs_BgService set LastStartedAt=StartedAt, LastFinishedAt=sysutcdatetime(),
            LastResulti=@result, LastMessage=@message, FailCount=case when @result=1 then 0 else FailCount+1 end,
            IsRunning=0,WorkerId=null,RunId=null,StartedAt=null,HeartbeatAt=null,LeaseUntil=null,
            NextRunAt=case when IsActived=1 then dateadd(second,iif(@result=6,0,IntervalSeconds),sysutcdatetime()) end
        output deleted.EnvCode,deleted.JobCode,deleted.RunId,deleted.WorkerId,deleted.StartedAt,inserted.LastFinishedAt,
            inserted.LastResulti,@processed,@succeeded,@failed,inserted.LastMessage
        into dbo.tb_Jobs_RunOutbox(EnvCode,JobCode,RunId,WorkerId,StartedAt,FinishedAt,Resulti,Processed,Succeeded,Failed,Message)
        where IsRunning=1 and IsDeleted=0
        """;

    public Task Recover(string env, CancellationToken ct) => Sql(DbKeys.Base,
        Release + " and EnvCode=@env and LeaseUntil<=sysutcdatetime()",
        new { env, result = 6, message = "Interrupted", processed = 0, succeeded = 0, failed = 0 }, ct);

    public async Task<(int Size, int Timeout)?> Claim(string env, string code, Guid run, string worker, CancellationToken ct)
    {
        var row = (await Sql(DbKeys.Base, """
            update dbo.tb_Jobs_BgService set IsRunning=1,RunId=@run,WorkerId=@worker,StartedAt=sysutcdatetime(),
                HeartbeatAt=sysutcdatetime(),LeaseUntil=dateadd(second,60,sysutcdatetime()),NextRunAt=null
            output inserted.BatchSize,inserted.TimeoutSeconds
            where EnvCode=@env and JobCode=@code and IsDeleted=0 and IsActived=1 and IsRunning=0
              and (NextRunAt is null or NextRunAt<=sysutcdatetime())
            """, new { env, code, run, worker }, ct)).SingleOrDefault();
        return row == null ? null : ((int)row["BatchSize"]!, (int)row["TimeoutSeconds"]!);
    }

    const string Owner = " and RunId=@run and WorkerId=@worker and LeaseUntil>sysutcdatetime()";
    public async Task<bool> Renew(Guid run, string worker, CancellationToken ct) =>
        (await Sql(DbKeys.Base, """
            update dbo.tb_Jobs_BgService set HeartbeatAt=sysutcdatetime(),LeaseUntil=dateadd(second,60,sysutcdatetime())
            output inserted.Id where IsRunning=1 and IsDeleted=0
            """ + Owner, new { run, worker }, ct)).Count == 1;

    public Task Finish(Guid run, string worker, int result, int processed, int failed, string message) =>
        Sql(DbKeys.Base, Release + Owner, new { run, worker, result, processed, succeeded = processed - failed, failed, message }, CancellationToken.None);

    // The outbox and its destination share the same fixed column names. A crash between
    // delivery and acknowledgement can only replay the same unique EventId.
    public async Task Flush(bool runs, CancellationToken ct)
    {
        var key = runs ? DbKeys.Base : DbKeys.Bzss;
        var source = runs ? "tb_Jobs_RunOutbox" : "tb_Order_MasarOutbox";
        var target = runs ? "tb_Logs_JobRun" : "tb_Logs_OrderMasar";
        var fields = runs
            ? "EnvCode,JobCode,RunId,WorkerId,StartedAt,FinishedAt,Resulti,Processed,Succeeded,Failed,Message"
            : "EnvCode,JobCode,EventId,TraceId,ServiceName,CreateTime,RunId,OrderId,WaybillId,WaybillNo,TriggerType,UserId,RequestId,DurationMs,HttpStatus,ResultCode,MasarSeenAt,ApplyResult,FailReason";
        foreach (var row in await Sql(key, $"select top(200) Id,{fields} from dbo.{source} order by Id", null, ct))
        {
            if (runs)
            {
                row["EventId"] = row["RunId"];
                row["TraceId"] = row["RunId"]!.ToString();
                // Delivery may be retried by the other host after a switch.
                row["ServiceName"] = row["WorkerId"] is string worker && worker.StartsWith("LinkWin.Job.Con/", StringComparison.Ordinal)
                    ? "LinkWin.Job.Con" : "LinkWin.Job.Wkr";
                row["CreateTime"] = row["FinishedAt"];
            }
            var columns = runs ? fields + ",EventId,TraceId,ServiceName,CreateTime" : fields;
            await Sql(DbKeys.Logs, $"""
                insert dbo.{target}({columns}) select @{columns.Replace(",", ",@")}
                where not exists(select 1 from dbo.{target} with(updlock,holdlock) where EventId=@EventId)
                """, row, ct);
            await Sql(key, $"delete dbo.{source} where Id=@id", new { id = row["Id"] }, ct);
        }
    }
}
