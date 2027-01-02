using System.Text.Json;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.IntegrationTests;

public class AuthWriteDefaultsTests
{
    private static T Read<T>(string json)
    {
        var options = new JsonSerializerOptions(JsonSerializerDefaults.Web);
        AuthWriteDefaults.Configure(options);
        return JsonSerializer.Deserialize<T>(json, options)!;
    }

    [Fact]
    public void CreateDefaultsOnlyNonNullableFields()
    {
        var menu = Read<AppsMenuCreateDto>("""{"parentId":null,"sortIndex":"","iconName":null,"crudInfoId":null}""");
        Assert.Equal(0, menu.ParentId);
        Assert.Equal(0, menu.SortIndex);
        Assert.Equal("", menu.IconName);
        Assert.Equal("", menu.MenuCode);
        Assert.Null(menu.CrudInfoId);
        Assert.Null(menu.IsExpand);
        Assert.Null(menu.RoutePath);
    }

    [Fact]
    public void UpdatePreservesNullableAndOmittedValues()
    {
        var user = Read<UserUpdateDto>("""{"phone":null,"password":null,"nickName":"张三"}""");
        Assert.Equal("", user.Phone);
        Assert.Equal("张三", user.NickName);
        Assert.Null(user.Password);
        Assert.False(user.HasLanguage);
        var menu = Read<AppsMenuUpdateDto>("""{"parentId":"12","sortIndex":7,"isExpand":false}""");
        Assert.Equal(12, menu.ParentId);
        Assert.False(menu.IsExpand);
        Assert.Equal(7, menu.SortIndex);
        Assert.Throws<JsonException>(() => Read<AppsMenuUpdateDto>("""{"parentId":"invalid"}"""));
    }
}
