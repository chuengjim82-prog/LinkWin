namespace LinkWin.Serv.Bzss.Order;

public sealed record MasarResult(MasarOutcome Outcome, string? WaybillNo = null,
    DateTimeOffset? EventAt = null, int? HttpStatus = null, int? RetryAfterSeconds = null)
{
    public MasarOutcome Validate(string number)
    {
        if (Outcome != MasarOutcome.Online) return Outcome;
        if (WaybillNo != number) return MasarOutcome.Mismatch;
        return EventAt == null || EventAt.Value.UtcDateTime <= DateTime.UnixEpoch || EventAt > DateTimeOffset.UtcNow
            ? MasarOutcome.MissingTime : MasarOutcome.Online;
    }
}
