using LinkWin.Serv.Base.Auth;

namespace LinkWin.Service.Tests;

public class UserEmailTests
{
    [Theory]
    [InlineData(null, "")]
    [InlineData("", "")]
    [InlineData("  \t ", "")]
    [InlineData(" Test@Example.COM ", "test@example.com")]
    public void NormalizeOptionalEmail(string? input, string expected)
        => Assert.Equal(expected, UserEmailHelper.Normalize(input));
}
