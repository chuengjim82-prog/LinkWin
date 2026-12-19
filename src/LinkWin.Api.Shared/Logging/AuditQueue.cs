using System.Collections.Concurrent;
using System.Text.Json;
using System.Threading.Channels;
using LinkWin.Ent.Logs;
using LinkWin.Repo.Logs;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace LinkWin.Api.Shared.Logging;

public sealed class AuditQueue(ILogRepository repository, IConfiguration config, IHostEnvironment env,
    IDataProtectionProvider protection, ILogger<AuditQueue> logger) : BackgroundService
{
    private readonly Channel<LogEntry> queue = Channel.CreateBounded<LogEntry>(
        Math.Clamp(config.GetValue("Logs:QueueCapacity", 10000), 1, 1000000));
    private readonly int batchSize = Math.Clamp(config.GetValue("Logs:BatchSize", 100), 1, 1000);
    private readonly int retries = Math.Clamp(config.GetValue("Logs:MaxRetryCount", 3), 0, 8);
    private readonly int replaySize = Math.Clamp(config.GetValue("Logs:ReplayBatchSize", 500), 1, 10000);
    private readonly TimeSpan flush = Interval(config, "FlushIntervalSeconds", 2);
    private readonly TimeSpan replay = Interval(config, "ReplayIntervalSeconds", 60);
    private readonly TimeSpan shutdown = Interval(config, "ShutdownTimeoutSeconds", 10);
    private readonly ConcurrentDictionary<Guid, byte> active = new();
    private long dropped, deferred, isolated;
    public long IsolatedCount => Interlocked.Read(ref isolated);
    public long PendingCount { get; private set; }
    public DateTime? OldestPendingUtc { get; private set; }
    public long DroppedCount => Interlocked.Read(ref dropped);
    public long DeferredCount => Interlocked.Read(ref deferred);

    private static TimeSpan Interval(IConfiguration config, string key, int seconds) =>
        TimeSpan.FromSeconds(Math.Clamp(config.GetValue("Logs:" + key, seconds), 1, 3600));

    private readonly IDataProtector protector = protection.CreateProtector("LinkWin.Audit.Pending.v1");
    private readonly string folder = Path.Combine(config["Logs:PendingPath"] ??
        Path.Combine(env.ContentRootPath, "App_Data","pending-logs"),env.ApplicationName);

    private string PathOf(LogEntry row) => Path.Combine(folder,row.EventId.ToString("N")+".pending");

    public async Task WriteAsync(LogEntry row)
    {
        var persisted = false;
        if (row is not AccessLog)
        {
            if (!active.TryAdd(row.EventId, 0)) return;
            var file = PathOf(row);
            try
            {
                Directory.CreateDirectory(folder);
                var encrypted = protector.Protect(JsonSerializer.Serialize<LogEntry>(row));
                await File.WriteAllTextAsync(file + ".tmp", encrypted);
                File.Move(file + ".tmp", file);
                persisted = true;
            }
            catch (Exception ex)
            {
                logger.LogWarning("Audit spool unavailable: {Type}", ex.GetType().Name);
                DeleteFile(file + ".tmp");
            }
        }
        if (queue.Writer.TryWrite(row)) return;
        active.TryRemove(row.EventId, out _);
        if (persisted) Interlocked.Increment(ref deferred);
        else Interlocked.Increment(ref dropped);
    }

    private void DeleteFile(string file)
    {
        try { File.Delete(file); }
        catch (Exception ex) { logger.LogWarning("Audit cleanup failed: {Type}", ex.GetType().Name); }
    }

    // Keep only the oldest replay candidates in memory. Failed attempts move to the back.
    private IEnumerable<string> ScanPending(CancellationToken ct)
    {
        var candidates = new PriorityQueue<string, long>();
        long count = 0;
        DateTime? oldest = null;
        foreach (var file in new DirectoryInfo(folder).EnumerateFiles("*.pending"))
        {
            ct.ThrowIfCancellationRequested();
            if (!Guid.TryParseExact(Path.GetFileNameWithoutExtension(file.Name), "N", out var id)) continue;
            count++;
            if (oldest == null || file.CreationTimeUtc < oldest) oldest = file.CreationTimeUtc;
            if (active.ContainsKey(id)) continue;
            candidates.Enqueue(file.FullName, -file.LastWriteTimeUtc.Ticks);
            if (candidates.Count > replaySize) candidates.Dequeue();
        }
        PendingCount = count;
        OldestPendingUtc = oldest;
        if (count > 0)
            logger.LogInformation("Audit spool: {Pending} pending, oldest {OldestUtc}, {Isolated} isolated since start",
                count, oldest, IsolatedCount);
        return candidates.UnorderedItems.OrderByDescending(x => x.Priority).Select(x => x.Element);
    }

    private void Postpone(string file)
    {
        try { File.SetLastWriteTimeUtc(file, DateTime.UtcNow); }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            logger.LogWarning("Cannot postpone audit event: {Type}", ex.GetType().Name);
        }
    }

    private async Task ReplayAsync(CancellationToken ct)
    {
        try
        {
            if (!Directory.Exists(folder)) return;
            foreach (var file in ScanPending(ct))
            {
                ct.ThrowIfCancellationRequested();
                if (!Guid.TryParseExact(Path.GetFileNameWithoutExtension(file), "N", out var id)
                    || !active.TryAdd(id, 0)) continue;
                var queued = false;
                try
                {
                    var data = await File.ReadAllTextAsync(file, ct);
                    var row = JsonSerializer.Deserialize<LogEntry>(protector.Unprotect(data));
                    if (row == null || row.EventId != id) throw new JsonException();
                    queued = queue.Writer.TryWrite(row);
                    if (!queued) break;
                }
                catch (Exception ex) when (ex is JsonException or System.Security.Cryptography.CryptographicException or FormatException)
                {
                    logger.LogWarning("Quarantining unreadable audit event {Id}: {Type}", id, ex.GetType().Name);
                    Isolate(file, ".invalid");
                }
                catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
                {
                    logger.LogWarning("Audit read failed: {Type}", ex.GetType().Name);
                    Postpone(file);
                }
                finally { if (!queued) active.TryRemove(id, out _); }
            }
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            logger.LogWarning("Cannot read audit spool: {Type}", ex.GetType().Name);
        }
    }

    private bool Isolate(string file, string suffix)
    {
        try
        {
            File.Move(file, file + suffix);
            Interlocked.Increment(ref isolated);
            return true;
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
        {
            logger.LogWarning("Cannot isolate audit event: {Type}", ex.GetType().Name);
            Postpone(file);
            return false;
        }
    }

    private async Task SaveAsync(LogEntry[] group, CancellationToken ct, bool split = false)
    {
        for (var attempt = 0; ; attempt++)
        {
            try
            {
                await repository.SaveAsync(group, ct);
                foreach (var row in group)
                    if (row is not AccessLog) DeleteFile(PathOf(row));
                return;
            }
            catch (Exception ex) when (!ct.IsCancellationRequested)
            {
                logger.LogWarning("Audit write {Kind} attempt {Attempt} failed: {Type}",
                    group[0].GetType().Name, attempt + 1, ex.GetType().Name);
                if (LogRepository.IsDataError(ex))
                {
                    if (group.Length > 1)
                    {
                        var middle = group.Length / 2;
                        await SaveAsync(group[..middle], ct, true);
                        await SaveAsync(group[middle..], ct, true);
                        return;
                    }
                    // A split leaf has already failed as part of its parent batch.
                    if (split || attempt == retries)
                    {
                        var row = group[0];
                        logger.LogWarning("SQL rejected audit event {EventId}", row.EventId);
                        if (row is not AccessLog && Isolate(PathOf(row), ".rejected")) return;
                        break;
                    }
                }
                if (attempt == retries || split) break;
                await Task.Delay(500 * (1 << attempt), ct);
            }
        }
        foreach (var row in group)
        {
            if (row is not AccessLog && File.Exists(PathOf(row)))
            {
                Postpone(PathOf(row));
                Interlocked.Increment(ref deferred);
            }
            else Interlocked.Increment(ref dropped);
        }
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await Task.Yield();
        var nextReplay = DateTime.MinValue;
        var batch = new List<LogEntry>(batchSize);
        long lastDropped = 0, lastDeferred = 0;
        while (!stoppingToken.IsCancellationRequested)
        {
            if (DateTime.UtcNow >= nextReplay)
            {
                var lost = DroppedCount;
                var pending = DeferredCount;
                if (lost != lastDropped || pending != lastDeferred)
                    logger.LogWarning("Audit queue since last check: {Dropped} dropped, {Deferred} deferred",
                        lost - lastDropped, pending - lastDeferred);
                (lastDropped, lastDeferred) = (lost, pending);
                await ReplayAsync(stoppingToken);
                nextReplay = DateTime.UtcNow + replay;
            }
            batch.Clear();
            using var timer = CancellationTokenSource.CreateLinkedTokenSource(stoppingToken);
            timer.CancelAfter(flush);
            try
            {
                while (batch.Count < batchSize && await queue.Reader.WaitToReadAsync(timer.Token))
                    while (batch.Count < batchSize && queue.Reader.TryRead(out var row)) batch.Add(row);
            }
            catch (OperationCanceledException) when (!stoppingToken.IsCancellationRequested) { }
            if (batch.Count == 0 && queue.Reader.Completion.IsCompleted) break;
            foreach (var group in batch.GroupBy(r => r.GetType()))
            {
                await SaveAsync(group.ToArray(), stoppingToken);
                foreach (var row in group) active.TryRemove(row.EventId, out _);
            }
        }
    }

    public override async Task StopAsync(CancellationToken cancellationToken)
    {
        queue.Writer.TryComplete();
        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        timeout.CancelAfter(shutdown);
        try
        {
            if (ExecuteTask != null) await ExecuteTask.WaitAsync(timeout.Token);
        }
        catch (OperationCanceledException) when (timeout.IsCancellationRequested)
        {
            logger.LogWarning("Audit drain timed out with {Count} queued", queue.Reader.Count);
        }
        finally { await base.StopAsync(timeout.Token); }
    }
}
