namespace LinkWin.Core.Dtos;

public static class UserAvatar
{
    public const string App = "BASE";
    public const string Area = "Auth";
    public const string Owner = "User";
    // 仅由基础服务登记。文件服务首次处理时核实头像路径并固定实际存储目标。
    public const string PendingDeleteRoute = "pending:avatar";
    public const int MaxBytes = 2 * 1024 * 1024;

    public static bool IsImage(string? type, long? size) =>
        size is >= 12 and <= MaxBytes && type is "image/jpeg" or "image/png" or "image/webp";
}
