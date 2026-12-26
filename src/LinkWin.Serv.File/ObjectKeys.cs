using LinkWin.Ent.File;

namespace LinkWin.Serv.File;

public static class ObjectKeys
{
    internal static string Build(FileArea area, long? ownerId, string? fileNameN) =>
        Build(area.AppName, area.AreaName, area.OwnerKey, ownerId, fileNameN);

    public static string Build(string? appName, string? areaName, string? ownerKey, long? ownerId, string? fileNameN) =>
        TryBuild(appName, areaName, ownerKey, ownerId, fileNameN) ?? throw new BusinessException("文件对象路径不完整或无效");

    // 列表可能包含只有元数据的记录，不为其生成可访问地址。
    internal static string? TryBuild(string? appName, string? areaName, string? ownerKey, long? ownerId, string? fileNameN)
    {
        appName = appName?.Trim();
        areaName = areaName?.Trim();
        ownerKey = ownerKey?.Trim();
        if (!ObjectKeyRules.IsSegment(appName) || !ObjectKeyRules.IsSegment(areaName) ||
            !ObjectKeyRules.IsSegment(ownerKey) || ownerId is null or 0 || !ObjectKeyRules.IsSegment(fileNameN))
            return null;
        return FormattableString.Invariant($"{appName}/{areaName}/{ownerKey}/{ownerId}/{fileNameN}");
    }

    public static string PublicUrl(string? bindDomain, string objectKey)
    {
        if (string.IsNullOrWhiteSpace(bindDomain)) return "";
        var domain = bindDomain.Trim().TrimEnd('/');
        if (!domain.Contains("://", StringComparison.Ordinal)) domain = "http://" + domain;
        return $"{domain}/{string.Join('/', objectKey.Split('/').Select(Uri.EscapeDataString))}";
    }

    public static string NewFileName(string original)
    {
        var ext = Path.GetExtension(original);
        if (ext.Length > 20) ext = "";
        return Guid.NewGuid().ToString("N") + ext;
    }
}
