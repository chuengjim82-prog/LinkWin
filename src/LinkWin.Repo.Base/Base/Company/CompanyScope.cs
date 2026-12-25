namespace LinkWin.Repo.Base.Base;

public sealed class CompanyScope
{
    // null 表示未启用范围限制，空集合表示没有可访问的公司。
    public int[]? Ids { get; set; } = [];
}
