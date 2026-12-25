using LinkWin.Api.Base.Validators;
using LinkWin.Dtos.Base.Auth;
using Xunit;

namespace LinkWin.IntegrationTests;

public class UserEmailValidationTests
{
    [Theory]
    [InlineData(null, true)]
    [InlineData("", true)]
    [InlineData("  ", true)]
    [InlineData("user@example.com", true)]
    [InlineData("invalid", false)]
    public void EmailIsOptionalForCreateAndUpdate(string? email, bool valid)
    {
        var create = new UserCreateDto
        {
            UserName = "test", NickName = "test", Password = "test123", Email = email
        };
        var update = new UserUpdateDto { UserName = "test", NickName = "test", Email = email };

        Assert.Equal(valid, new UserCreateDtoValidator().Validate(create).IsValid);
        Assert.Equal(valid, new UserUpdateDtoValidator().Validate(update).IsValid);
    }
}
