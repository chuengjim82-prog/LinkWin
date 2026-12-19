namespace LinkWin.Repo.Bzss.FinsXs;

public sealed record BjTemplateFilter(string[] Codes, string? Name, int? KindId, int? ServTypeId, bool? Active,
    string? Creator, string? Remark, DateTime? From, DateTime? Before);
