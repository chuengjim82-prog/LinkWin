using System.Collections.Concurrent;
using LinkWin.Core.Localization;
using Microsoft.Extensions.Caching.Memory;

namespace LinkWin.Api.Shared.Services;

public sealed class LanguageCache(IMemoryCache cache, ILanguageVersionSource? source = null, TimeProvider? clock = null)
    : ILanguageCache
{
    private static readonly TimeSpan PollInterval = TimeSpan.FromSeconds(5);
    private static readonly TimeSpan ResourceLifetime = TimeSpan.FromMinutes(30);
    private static readonly TimeSpan DataLifetime = TimeSpan.FromMinutes(10);
    private readonly TimeProvider time = clock ?? TimeProvider.System;
    private readonly SemaphoreSlim refresh = new(1, 1);
    private readonly ConcurrentDictionary<string, TaskCompletionSource<bool>> loading = new();
    private sealed record Snapshot(LanguageVersions Versions, long Checked, long Generation);
    private volatile Snapshot? snapshot;
    private long generation;
    private string? upstream;

    public string Version => snapshot?.Versions.Revision ?? Volatile.Read(ref generation).ToString();

    // 提交后要求下次读取重新检查，不清空无关的缓存项。回滚不发送通知。
    public void Invalidate() => Interlocked.Increment(ref generation);

    public void Observe(string next)
    {
        if (Interlocked.Exchange(ref upstream, next) != next && Version != next) Invalidate();
    }

    private bool Current(Snapshot? state) => state != null &&
        state.Generation == Volatile.Read(ref generation) && time.GetElapsedTime(state.Checked) < PollInterval;

    public async Task<LanguageVersions?> VersionsAsync(CancellationToken ct)
    {
        if (source == null) return null;
        var state = snapshot;
        if (Current(state)) return state!.Versions;
        await refresh.WaitAsync(ct);
        try
        {
            while (!Current(snapshot))
            {
                var before = Volatile.Read(ref generation);
                var versions = await source.ReadAsync(snapshot?.Versions, ct);
                snapshot = new(versions, time.GetTimestamp(), before);
            }
            return snapshot!.Versions;
        }
        finally { refresh.Release(); }
    }

    // 等待者只等加载完成信号，不共享首个请求的取消令牌、异常或作用域服务。
    public async Task<T> GetAsync<T>(string key, Func<Task<T>> load, CancellationToken ct = default) where T : class
    {
        var identity = "language:" + (source == null ? Version + ":" : "") + key;
        while (true)
        {
            if (cache.TryGetValue<T>(identity, out var hit) && hit != null) return hit;
            var gate = new TaskCompletionSource<bool>(TaskCreationOptions.RunContinuationsAsynchronously);
            var active = loading.GetOrAdd(identity, gate);
            if (active != gate)
            {
                await active.Task.WaitAsync(ct);
                continue;
            }
            try
            {
                if (cache.TryGetValue<T>(identity, out hit) && hit != null) return hit;
                var result = await load();
                return cache.Set(identity, result, source == null ? TimeSpan.FromSeconds(15) : ResourceLifetime);
            }
            finally { Complete(identity, gate); }
        }
    }

    private void Complete(string key, TaskCompletionSource<bool> gate)
    {
        loading.TryRemove(key, out _);
        gate.TrySetResult(true);
    }

    public async Task<List<TranslationRow>> ReadAsync(ILanguageStore store, LangAreaType type, int[]? ids,
        int? app, LanguageVersions? versions, CancellationToken ct)
    {
        if (versions == null) return await store.ReadAsync(type, ids, app, ct);
        var data = type == LangAreaType.Data;
        var result = new List<TranslationRow>();
        var pending = new Dictionary<int, string>();
        var missing = new List<int>();
        if (data)
        {
            foreach (var id in ids!)
            {
                if (versions.Data.TryGetValue(id, out var scope)) pending[id] = Key(scope);
                else missing.Add(id); // 另一实例刚新增的名称可能先于版本轮询可见，不缓存负结果。
            }
        }
        else
        {
            foreach (var scope in versions.Modules(type, app!.Value)) pending[scope.Id] = Key(scope);
        }

        string Key(LanguageScope scope) => $"language:rows:{type}:{scope.Id}:{versions.Options}:{scope.Stamp}";
        while (pending.Count != 0 || missing.Count != 0)
        {
            ct.ThrowIfCancellationRequested();
            var owned = new Dictionary<int, TaskCompletionSource<bool>>();
            var waits = new List<Task>();
            try
            {
                foreach (var (id, key) in pending.ToArray())
                {
                    if (cache.TryGetValue<TranslationRow[]>(key, out var rows) && rows != null)
                    {
                        result.AddRange(rows);
                        pending.Remove(id);
                        continue;
                    }
                    var gate = new TaskCompletionSource<bool>(TaskCreationOptions.RunContinuationsAsynchronously);
                    var active = loading.GetOrAdd(key, gate);
                    if (active != gate) waits.Add(active.Task);
                    else if (cache.TryGetValue<TranslationRow[]>(key, out rows) && rows != null)
                    {
                        // 检查和抢占之间可能已有其他请求完成读取。
                        Complete(key, gate);
                        result.AddRange(rows);
                        pending.Remove(id);
                    }
                    else owned.Add(id, gate);
                }

                if (owned.Count != 0 || missing.Count != 0)
                {
                    var rows = await store.ReadAsync(type, [.. owned.Keys, .. missing], app, ct);
                    var groups = rows.ToLookup(row => data ? row.Id : row.AreaId);
                    foreach (var id in owned.Keys)
                        cache.Set(pending[id], groups[id].ToArray(), data ? DataLifetime : ResourceLifetime);
                    result.AddRange(rows);
                    missing.Clear();
                }
            }
            finally
            {
                // 先释放本批次所拥有的键，再等其他批次，避免部分重叠时互相等待。
                foreach (var (id, gate) in owned)
                {
                    Complete(pending[id], gate);
                    pending.Remove(id);
                }
            }
            if (waits.Count != 0) await Task.WhenAll(waits).WaitAsync(ct);
        }
        return result;
    }
}
