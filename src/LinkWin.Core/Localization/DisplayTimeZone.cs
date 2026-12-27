using LinkWin.Core.Dtos;

namespace LinkWin.Core.Localization;

public static class DisplayTimeZone
{
    public static bool Supported(string id) => id == "UTC" ||
        id is { Length: <= 100 } && id.Contains('/') &&
        TimeZoneInfo.TryConvertIanaIdToWindowsId(id, out _) && TimeZoneInfo.TryFindSystemTimeZoneById(id, out _);

    // 未携带时区的旧客户端继续以 UTC 查询。
    public static TimeZoneInfo Resolve(string? id) => id is null or "UTC" ? TimeZoneInfo.Utc :
        Supported(id) ? TimeZoneInfo.FindSystemTimeZoneById(id) : throw new BusinessException("无效的时区");

    public static DateTime StartUtc(DateTime date, TimeZoneInfo zone)
    {
        var wall = DateTime.SpecifyKind(date.Date, DateTimeKind.Unspecified);
        while (zone.IsInvalidTime(wall)) wall = wall.AddMinutes(1);
        return zone.IsAmbiguousTime(wall)
            ? new DateTimeOffset(wall, zone.GetAmbiguousTimeOffsets(wall).Max()).UtcDateTime
            : TimeZoneInfo.ConvertTimeToUtc(wall, zone);
    }
}
