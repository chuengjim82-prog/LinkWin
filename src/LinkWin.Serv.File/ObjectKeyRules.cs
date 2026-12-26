namespace LinkWin.Serv.File;

internal static class ObjectKeyRules
{
    public static bool IsSegment(string? value) =>
        !string.IsNullOrWhiteSpace(value) && value is not ("." or "..") &&
        !value.Contains('/') && !value.Contains('\\') && value.IndexOfAny(Path.GetInvalidFileNameChars()) < 0;

    public static string RequireDirectory(string? value, string label, int maxBytes)
    {
        var text = value?.Trim() ?? "";
        if (text.Length == 0) throw new BusinessException($"请填写{label}");
        if (!IsSegment(text)) throw new BusinessException($"{label}必须是有效的单级目录名");
        if (text.Sum(ch => ch <= 0x7f ? 1 : 2) > maxBytes)
            throw new BusinessException($"{label}不能超过 {maxBytes} 个字节");
        return text;
    }

    public static string Normalize(string? objectKey)
    {
        if (string.IsNullOrWhiteSpace(objectKey)) throw new BusinessException("对象路径无效");
        var normalized = objectKey.Replace('\\', '/').Trim('/');
        if (normalized.Length == 0) throw new BusinessException("对象路径无效");
        foreach (var segment in normalized.Split('/'))
        {
            if (!IsSegment(segment))
                throw new BusinessException("对象路径无效");
        }
        return normalized;
    }
}
