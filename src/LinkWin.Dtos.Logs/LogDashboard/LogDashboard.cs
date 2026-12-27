namespace LinkWin.Dtos.Logs;

public record LogDashboard(List<LogBucket> Buckets, List<LogSummary> Recent);
