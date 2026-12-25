using System.Text.RegularExpressions;

namespace LinkWin.Core;

public static class FunctionRoute
{
    // ASP.NET 路由参数的名称、类型约束不构成业务权限边界。
    public static string Normalize(string path) =>
        Regex.Replace("/" + path.Trim().Trim('/').ToLowerInvariant(), @"\{[^{}]+\}", "{id}");
}
