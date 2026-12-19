namespace LinkWin.Repo.Bzss.FinsCg;

public sealed record BjTemplateFilter(string[] Codes, string? Name, int? KindId, int? ServTypeId, bool? Active,
    string? Creator, string? Remark, DateTime? From, DateTime? Before);
