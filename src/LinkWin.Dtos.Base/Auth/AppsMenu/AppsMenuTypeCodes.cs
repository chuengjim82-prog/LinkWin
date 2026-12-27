namespace LinkWin.Dtos.Base.Auth;

public static class AppsMenuTypeCodes
{
    /// <summary>将业务类型转换为持久化及接口代码；未定义枚举值会抛出异常。</summary>
    public static string ToCode(this AppsMenuType type) => type switch
    {
        AppsMenuType.Directory => "dir",
        AppsMenuType.Menu => "menu",
        _ => throw new ArgumentOutOfRangeException(nameof(type), type, "未定义的菜单类型")
    };

    /// <summary>严格解析接口代码，不接受旧别名、空白或大小写变体；失败时返回 false。</summary>
    public static bool TryParse(string? code, out AppsMenuType type)
    {
        switch (code)
        {
            case "dir": type = AppsMenuType.Directory; return true;
            case "menu": type = AppsMenuType.Menu; return true;
            default: type = default; return false;
        }
    }
}
