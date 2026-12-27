using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;

namespace LinkWin.Core.Tests;

public class DisplayTimeZoneTests
{
    [Theory]
    [InlineData("UTC", 0)]
    [InlineData("Asia/Shanghai", 480)]
    [InlineData("Asia/Riyadh", 180)]
    [InlineData("Asia/Dubai", 240)]
    [InlineData("Europe/London", 0)]
    [InlineData("America/New_York", -300)]
    [InlineData("Asia/Kathmandu", 345)]
    public void LocalMidnightUsesEffectiveOffset(string code, int minutes)
    {
        var midnight = new DateTime(2026, 12, 27);
        var utc = DisplayTimeZone.StartUtc(midnight, DisplayTimeZone.Resolve(code));
        Assert.Equal(DateTimeKind.Utc, utc.Kind);
        Assert.Equal(midnight.AddMinutes(-minutes), utc);
    }

    [Theory]
    [InlineData(3, 8, 23)]
    [InlineData(11, 1, 25)]
    public void NewYorkUsesCalendarDaysAcrossTransitions(int month, int day, int hours)
    {
        var zone = DisplayTimeZone.Resolve("America/New_York");
        var start = new DateTime(2026, month, day);
        Assert.Equal(TimeSpan.FromHours(hours),
            DisplayTimeZone.StartUtc(start.AddDays(1), zone) - DisplayTimeZone.StartUtc(start, zone));
    }

    [Fact]
    public void MissingZonePreservesUtcButInvalidIdIsRejected()
    {
        Assert.Equal(TimeZoneInfo.Utc, DisplayTimeZone.Resolve(null));
        Assert.Throws<BusinessException>(() => DisplayTimeZone.Resolve("Invalid/Zone"));
    }
}
