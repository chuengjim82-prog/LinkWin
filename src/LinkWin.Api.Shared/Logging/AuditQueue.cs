using System.Text.Json;
using System.Threading.Channels;
using LinkWin.Ent.Logs;
using LinkWin.Repo.Logs;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace LinkWin.Api.Shared.Logging;

public sealed class AuditQueue(LogRepository repository, IConfiguration config, IHostEnvironment env,
    IDataProtectionProvider protection, ILogger<AuditQueue> logger) : BackgroundService
{
    private readonly Channel<LogEntry> queue = Channel.CreateBounded<LogEntry>(10000);
    private readonly IDataProtector protector = protection.CreateProtector("LinkWin.Audit.Pending.v1");
    private readonly string folder = Path.Combine(config["Logs:PendingPath"] ??
        Path.Combine(env.ContentRootPath, "App_Data","pending-logs"),env.ApplicationName);

    private string PathOf(LogEntry row) => Path.Combine(folder,row.EventId.ToString("N")+".pending");

    public void Write(LogEntry row)
    {
        if (row is not AccessLog)
        {
            try
            {
                Directory.CreateDirectory(folder);
                var file = PathOf(row);
                File.WriteAllText(file+".tmp",protector.Protect(JsonSerializer.Serialize<LogEntry>(row)));
                File.Move(file+".tmp",file);
            }
            catch (Exception ex) { logger.LogWarning("Audit spool unavailable: {Type}",ex.GetType().Name); }
        }
        if (!queue.Writer.TryWrite(row)) logger.LogWarning("Audit queue full: {Kind}",row.GetType().Name);
    }

    private void Replay()
    {
        try
        {
            if (!Directory.Exists(folder)) return;
            foreach (var file in Directory.EnumerateFiles(folder,"*.pending").Take(500))
            {
                try
                {
                    var row = JsonSerializer.Deserialize<LogEntry>(protector.Unprotect(File.ReadAllText(file)));
                    if (row!=null && !queue.Writer.TryWrite(row)) break;
                }
                catch (Exception e) { logger.LogWarning("Cannot replay audit event: {Type}",e.GetType().Name); }
            }
        }
        catch (Exception e) { logger.LogWarning("Cannot read audit spool: {Type}",e.GetType().Name); }
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await Task.Yield();
        var retryAt = DateTime.MinValue;
        while (!stoppingToken.IsCancellationRequested)
        {
            if (DateTime.UtcNow>=retryAt)
            {
                Replay();
                retryAt=DateTime.UtcNow.AddMinutes(1);
            }
            if (queue.Reader.Count<100) await Task.Delay(2000,stoppingToken);
            var batch = new List<LogEntry>();
            while (batch.Count<100 && queue.Reader.TryRead(out var row)) batch.Add(row);
            if (batch.Count==0) continue;
            foreach (var group in batch.GroupBy(r=>r.GetType()))
            {
                for (var attempt=0;attempt<=3;attempt++)
                {
                    try
                    {
                        await repository.SaveAsync(group);
                        foreach (var item in group.Where(r=>r is not AccessLog)) File.Delete(PathOf(item));
                        break;
                    }
                    catch (Exception ex)
                    {
                        logger.LogWarning("Audit write {Kind} attempt {Attempt} failed: {Type}",group.Key.Name,attempt+1,ex.GetType().Name);
                        if(attempt<3) await Task.Delay(500*(1<<attempt),stoppingToken);
                    }
                }
            }
        }
    }
}
