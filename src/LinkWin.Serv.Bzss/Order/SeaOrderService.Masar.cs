using System.Diagnostics;
using System.Text.Json;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Order;
using LinkWin.Repo.Bzss.Order;
using Microsoft.Extensions.Configuration;

namespace LinkWin.Serv.Bzss.Order;

public sealed partial class SeaOrderService
{
    string MasarEnv => config["Jobs:EnvCode"] ?? config["ASPNETCORE_ENVIRONMENT"] ?? "Production";
    bool Automatic => config.GetValue<bool>("Masar:AutoRegister");

    public Task<object> MasarInbox(int? read) =>
        db.RunTransactionAsync<object>(async () => await db.MasarInbox(read));

    public Task<List<int>> DueMasar(int size, CancellationToken ct) =>
        db.RunTransactionAsync(async () => (await db.DueMasar(MasarEnv, size)).Select(r => r.Number("Id")).ToList(), ct);

    public async Task<string> QueryMasar(int id, string? version, Guid? run, CancellationToken ct)
    {
        var manual = run == null;
        Require(user.IsAuthenticated && (manual ? user.UserId > 0 : user.UserId == 0 && user.UserNic == "Jobs.Masar"));
        Require(config.GetValue<bool>("Masar:Enabled") && masar != null, "MASAR 查询尚未启用，请手动登记");
        var lease = Guid.NewGuid();
        var ticket = await db.RunTransactionAsync(async () =>
        {
            var order = await db.LockOrderAsync(id);
            Require(!manual || version == order.Text("RowVer"), "订单已更新，请重新打开详情");
            var row = await db.ClaimMasar(id, MasarEnv, lease, manual);
            if (row == null) return null;
            var flow = new Flow(await db.ReadFlowAsync(order.Number("ServKindId"), order.Number("ServTypeId"), order.Number("ServNameId")));
            flow.Current(order, true);
            return row;
        }, ct);
        if (ticket == null)
        {
            Require(!manual, "订单不在待上网阶段或正在查询");
            return "Skipped";
        }

        var number = ticket.Text("WaybillNo");
        var same = number == ticket.Text("MasarCheckedNo");
        var cached = same ? ticket["MasarCandidateAt"] as DateTime? : null;
        var watch = Stopwatch.StartNew();
        MasarResult result;
        if (cached.HasValue)
            result = new(MasarOutcome.Online, number, DateTime.SpecifyKind(cached.Value, DateTimeKind.Utc));
        else if (string.IsNullOrWhiteSpace(number) || number.Any(char.IsControl))
            result = new(MasarOutcome.Invalid);
        else
        {
            using var timeout = CancellationTokenSource.CreateLinkedTokenSource(ct);
            timeout.CancelAfter(TimeSpan.FromSeconds(30));
            try { result = await masar!.Lookup(number, timeout.Token).WaitAsync(timeout.Token); }
            catch (OperationCanceledException) { result = new(MasarOutcome.Timeout); }
            catch (TimeoutException) { result = new(MasarOutcome.Timeout); }
            catch (Exception) { result = new(MasarOutcome.Unavailable); }
        }
        var outcome = result.Validate(number);
        var request = cached.HasValue && ticket["MasarRequestId"] is Guid previous ? previous : lease;
        DateTime? seen = outcome == MasarOutcome.Online ? result.EventAt!.Value.UtcDateTime : null;
        var log = new Row
        {
            ["EventId"] = lease,
            ["TraceId"] = Activity.Current?.TraceId.ToString() ?? lease.ToString("N"),
            ["ServiceName"] = manual ? "LinkWin.Api.Bzss" : config["Jobs:ServiceName"] ?? "LinkWin.Job.Wkr",
            ["CreateTime"] = DateTime.UtcNow,
            ["EnvCode"] = MasarEnv,
            ["JobCode"] = manual ? null : "Order.MasarPoll",
            ["RunId"] = run,
            ["OrderId"] = id,
            ["WaybillId"] = ticket["WaybillId"],
            ["WaybillNo"] = number,
            ["TriggerType"] = manual ? 1 : 2,
            ["UserId"] = user.UserId,
            ["RequestId"] = request,
            ["DurationMs"] = watch.ElapsedMilliseconds,
            ["HttpStatus"] = result.HttpStatus,
            ["ResultCode"] = cached.HasValue ? "Cached" : outcome.ToString(),
            ["MasarSeenAt"] = seen
        };
        return await db.RunTransactionAsync(async () =>
        {
            Row? order;
            try { order = await db.LockOrderAsync(id); }
            catch (BusinessException) { order = null; }
            var stale = ct.IsCancellationRequested || order?.Text("RowVer") != ticket.Text("RowVer")
                || !await db.OwnsMasar(ticket, MasarEnv, manual);
            var state = stale ? "Stale" : outcome.ToString();
            int? delay = null;
            var failures = 0;
            int Seconds(string key, int fallback) => 60 * Math.Clamp(config.GetValue("Masar:" + key, fallback), 1, 1440);
            if (!stale)
            {
                switch (outcome)
                {
                    case MasarOutcome.Pending:
                        delay = Seconds("IntervalMinutes", 30);
                        break;
                    case MasarOutcome.Online:
                        state = "Confirm";
                        if (!manual && Automatic)
                        {
                            db.MasarSavepoint(false);
                            try
                            {
                                var values = new Dictionary<string, JsonElement> { ["MasarSeenAt"] = JsonSerializer.SerializeToElement(seen) };
                                await ExecuteCore(new SeaCommand(request, "masar", id, ticket.Text("RowVer"), null, null, null, values), null, true);
                                state = "Registered";
                            }
                            catch (BusinessException ex)
                            {
                                db.MasarSavepoint(true);
                                state = ex.Message.Contains("附件") ? "Documents" : ex.Message.Contains("费") ? "Costs" : "Blocked";
                                delay = Seconds("RetryMinutes", 10);
                            }
                        }
                        break;
                    case MasarOutcome.Timeout or MasarOutcome.Limited or MasarOutcome.Unavailable:
                        failures = 1 + (same ? ticket.Number("MasarFailCount") : 0);
                        var backoff = failures >= config.GetValue("Masar:FailureThreshold", 3);
                        delay = Math.Max(backoff ? Seconds("BackoffMinutes", 60) : Seconds("RetryMinutes", 10),
                            Math.Clamp(result.RetryAfterSeconds ?? 0, 0, 31536000));
                        break;
                    case MasarOutcome.Unknown or MasarOutcome.Unauthorized:
                        failures = 1 + (same ? ticket.Number("MasarFailCount") : 0);
                        break;
                }
                if (state is not ("Registered" or "Pending") && (delay == null || seen.HasValue || failures >= 3))
                    await db.NoticeMasar(id, ticket.Number("WaybillId"), state, seen);
            }
            ticket["MasarFailCount"] = failures;
            log["ApplyResult"] = state;
            log["FailReason"] = state is "Registered" or "Confirm" or "Pending" ? null : state;
            await db.FinishMasar(ticket, log, delay, stale || state == "Registered");
            return state;
        });
    }
}
