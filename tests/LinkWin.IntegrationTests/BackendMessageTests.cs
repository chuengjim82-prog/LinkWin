using System.Security.Claims;
using System.Text.Json;
using FluentValidation;
using LinkWin.Api.Shared.Filters;
using LinkWin.Api.Shared.Middlewares;
using LinkWin.Api.Shared.Services;
using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;
using LinkWin.Service.Localization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Abstractions;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;

namespace LinkWin.IntegrationTests;

public class BackendMessageTests
{
    [Fact]
    public void FixedMessagesMatchSeedAndUnknownTextStaysUnchanged()
    {
        var sql = File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "Sql", "BackendMessages.sql"));
        var matches = System.Text.RegularExpressions.Regex.Matches(sql,
            @"\('Common\.(Error|Validation|Permission)','(\w+)',N'([^']+)'");
        Assert.Equal(470, matches.Count);
        Assert.Equal(matches.Count, matches.Select(x => x.Groups[2].Value).Distinct().Count());
        foreach (var row in matches.Skip(16).SkipLast(3))
        {
            var key = MessageKeys.FromOriginal(row.Groups[3].Value);
            Assert.Equal("Common." + row.Groups[1].Value, key?.Area);
            Assert.Equal(row.Groups[2].Value, key?.Key);
        }
        Assert.Null(new BusinessException("原密码错误：其他详情").Resource);
        Assert.Equal("Rule X{1}", MessageKeys.DocumentNumber("X{1}").Format("Rule {0}"));
    }

    [SqlFact]
    public async Task BackendSeedIsRepeatableAndKeepsEditedTranslations()
    {
        await using var db = new TestDatabase();
        await db.InitializeAsync(includeFixtures: false);
        await db.Sql("""
            CREATE TABLE dbo.tb_Auth_User(Id int,NickName nvarchar(50),IsAdmin bit,IsDeleted bit);
            INSERT dbo.tb_Auth_User VALUES(1,'test',1,0);
            CREATE TABLE dbo.tb_Basc_Language(Id int,LangCode varchar(10),IsDeleted bit,IsActived bit);
            INSERT dbo.tb_Basc_Language VALUES(2,'en',0,1),(3,'ar',0,1);
            CREATE TABLE dbo.tb_Basc_LangArea(Id int identity, AppsId int,ParentId int,AreaType int,AreaCode varchar(50),
                AreaName nvarchar(50),SortIndex int,IsDeleted bit,CreatorId int,CreatorNic varchar(50),CreateTime datetime);
            CREATE TABLE dbo.tb_Basc_LangItem(Id int identity,AreaId int,TextCode varchar(200),TextName nvarchar(250),
                DefaultVal nvarchar(250),SortIndex int,IsDeleted bit,CreatorId int,CreatorNic varchar(50),CreateTime datetime);
            CREATE TABLE dbo.tb_Basc_LangText(LangItemId int,LanguageId int,LangTextVal nvarchar(250),
                IsDeleted bit,CreatorId int,CreatorNic varchar(50),CreateTime datetime);
            """);
        var sql = File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "Sql", "BackendMessages.sql"))
            .Replace("DB_NAME()<>N'LinkWinBase'", "DB_NAME() NOT LIKE 'LinkWinTests[_]%'");
        await db.Sql(sql);
        await db.Sql("UPDATE dbo.tb_Basc_LangText SET LangTextVal=N'Edited' WHERE LanguageId=2;");
        await db.Sql(sql);
        await db.Sql("""
            IF (SELECT COUNT(*) FROM dbo.tb_Basc_LangArea WHERE AreaType=2 AND AppsId=0)<>3
                OR (SELECT COUNT(*) FROM dbo.tb_Basc_LangItem)<>470
                OR (SELECT COUNT(*) FROM dbo.tb_Basc_LangText)<>940
                OR (SELECT COUNT(*) FROM dbo.tb_Basc_LangText WHERE LanguageId=2 AND LangTextVal=N'Edited')<>470
                OR NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangText WHERE LanguageId=3 AND LangTextVal=N'السجل غير موجود')
                THROW 51560,'Backend language seed mismatch',1;
            """);
    }

    private record Form(string Code, string Name, string Note);

    private static ServiceProvider Services(string language, bool fail = false)
    {
        var services = new ServiceCollection();
        services.AddMemoryCache();
        services.AddSingleton<ILanguageCache, LanguageCache>();
        services.AddSingleton<ICurrentLanguage>(sp => sp.GetRequiredService<LanguageContext>());
        services.AddSingleton(new LanguageContext
        {
            Current = new(language switch { "en" => 2, "ar" => 3, "zh" => 1, _ => 0 }, language, "", false, false)
        });
        services.AddSingleton<ILanguageStore>(new Store(fail));
        services.AddSingleton<ILanguageResourceService, LanguageResourceService>();
        var validator = new InlineValidator<Form>();
        validator.RuleFor(x => x.Code).MaximumLength(4);
        validator.RuleFor(x => x.Name).NotEmpty();
        validator.RuleFor(x => x.Note).NotEmpty().WithMessage("保留专用提示");
        services.AddSingleton<IValidator<Form>>(validator);
        return services.BuildServiceProvider();
    }

    private static DefaultHttpContext Context(IServiceProvider services)
    {
        var http = new DefaultHttpContext { RequestServices = services };
        http.User = new ClaimsPrincipal(new ClaimsIdentity([new Claim("app_id", "2")], "test"));
        http.Response.Body = new MemoryStream();
        return http;
    }

    [Theory]
    [InlineData("zh", false, "记录不存在")]
    [InlineData("en", false, "Record not found")]
    [InlineData("ar", false, "السجل غير موجود")]
    [InlineData("", false, "Record not found")]
    [InlineData("ar", true, "记录不存在")]
    public async Task BusinessErrorUsesCurrentLanguageAndKeepsStatus(string language, bool fail, string expected)
    {
        using var services = Services(language, fail);
        var http = Context(services);
        var exception = new BusinessException(MessageKeys.RecordNotFound, ApiCodes.NotFound);
        await new GlobalExceptionMiddleware(_ => throw exception, NullLogger<GlobalExceptionMiddleware>.Instance)
            .InvokeAsync(http);
        Assert.Equal("记录不存在", exception.Message);
        Assert.Equal(404, http.Response.StatusCode);
        http.Response.Body.Position = 0;
        using var data = await JsonDocument.ParseAsync(http.Response.Body);
        Assert.Equal(expected, data.RootElement.GetProperty("message").GetString());
        Assert.Equal(404, data.RootElement.GetProperty("code").GetInt32());
        Assert.Equal(http.TraceIdentifier, data.RootElement.GetProperty("traceId").GetString());
    }

    [Theory]
    [InlineData(true, 500, "Internal server error")]
    [InlineData(false, 403, "保留原业务提示")]
    public async Task UnexpectedErrorsHideDetailsAndLegacyMessagesRemainIntact(bool unexpected, int status, string message)
    {
        using var services = Services("en");
        var http = Context(services);
        Exception error = unexpected ? new IOException("private details") : new BusinessException("保留原业务提示", ApiCodes.Forbidden);
        await new GlobalExceptionMiddleware(_ => throw error, NullLogger<GlobalExceptionMiddleware>.Instance)
            .InvokeAsync(http);
        http.Response.Body.Position = 0;
        using var data = await JsonDocument.ParseAsync(http.Response.Body);
        Assert.Equal(status, http.Response.StatusCode);
        Assert.Equal(message, data.RootElement.GetProperty("message").GetString());
        Assert.DoesNotContain("private details", data.RootElement.ToString());
    }

    [Fact]
    public async Task ValidatesLimitsAndKeepsCustomMessages()
    {
        using var services = Services("ar");
        var action = new ActionContext(Context(services), new RouteData(), new ActionDescriptor());
        var context = new ActionExecutingContext(action, [], new Dictionary<string, object?>
            { ["body"] = new Form("12345", "", "") }, new object());
        await new FluentValidationActionFilter().OnActionExecutionAsync(context, () => throw new InvalidOperationException());
        var problem = Assert.IsType<ValidationProblemDetails>(Assert.IsType<BadRequestObjectResult>(context.Result).Value);
        Assert.Equal("Code: الحد 4", problem.Errors["Code"].Single());
        Assert.Equal("Name: Required", problem.Errors["Name"].Single());
        Assert.Equal("保留专用提示", problem.Errors["Note"].Single());
    }

    [Fact]
    public async Task KnownBusinessErrorsKeepMachineReadableKey()
    {
        using var services = Services("en");
        var http = Context(services);
        await new GlobalExceptionMiddleware(_ => throw new BusinessException("原密码错误"),
            NullLogger<GlobalExceptionMiddleware>.Instance).InvokeAsync(http);
        http.Response.Body.Position = 0;
        using var data = await JsonDocument.ParseAsync(http.Response.Body);
        Assert.Equal("WrongPassword", data.RootElement.GetProperty("messageKey").GetString());
        Assert.Equal("Incorrect current password", data.RootElement.GetProperty("message").GetString());
    }

    [Theory]
    [InlineData("GET", "OK")]
    [InlineData("POST", "Success")]
    public async Task WriteFeedbackPreservesQueryProtocol(string method, string expected)
    {
        using var services = Services("en");
        var http = Context(services);
        http.Request.Method = method;
        var action = new ActionContext(http, new RouteData(), new ActionDescriptor());
        var context = new ResultExecutingContext(action, [], new EmptyResult(), new object());
        await new ApiResultFilter().OnResultExecutionAsync(context,
            () => Task.FromResult(new ResultExecutedContext(action, [], context.Result, context.Controller)));
        var result = Assert.IsType<LinkWin.Api.Shared.Dtos.ApiResult>(Assert.IsType<ObjectResult>(context.Result).Value);
        Assert.Equal(expected, result.Message);
        Assert.Equal(0, result.Code);
    }

    [Fact]
    public void InvalidTemplatesFallBackToChinese()
    {
        var key = MessageKeys.MaxLength(250);
        Assert.Equal("长度不能超过 250 个字符", key.Format("Limit {1}"));
        Assert.Equal(key.Format(), key.Format(null));
    }

    private sealed class Store(bool fail) : ILanguageStore
    {
        public Task<IReadOnlyList<LanguageOption>> OptionsAsync(CancellationToken ct) =>
            Task.FromResult<IReadOnlyList<LanguageOption>>([new(2, "en", "English", false, true)]);

        public Task<List<TranslationRow>> ReadAsync(LangAreaType type, int[]? ids, int? appsId, CancellationToken ct)
        {
            if (fail) throw new InvalidOperationException();
            Assert.Equal(LangAreaType.Backend, type);
            Assert.Equal(2, appsId);
            return Task.FromResult<List<TranslationRow>>([
                new(6, 0, "Common.Permission", "WrongPassword", "原密码错误", "en", "Incorrect current password"),
                new(7, 0, "Common.Error", "Success", "操作成功", "en", "Success"),
                new(1, 0, "Common.Error", "RecordNotFound", "记录不存在", "en", "Record not found"),
                new(1, 0, "Common.Error", "RecordNotFound", "记录不存在", "ar", "السجل غير موجود"),
                new(2, 0, "Common.Validation", "Required", "此项不能为空", "en", "Required"),
                new(4, 0, "Common.Error", "ServerError", "服务器内部错误", "en", "Internal server error"),
                new(3, 2, "Common.Validation", "MaxLength", "最多 {0}", "ar", "الحد {0}")
            ]);
        }

        public Task<List<int>> SearchAsync(int areaId, string keyword, CancellationToken ct) => throw new NotSupportedException();
        public Task<T> WriteAsync<T>(Func<ILanguageWriteSession, Task<T>> work, CancellationToken ct, bool business = false) =>
            throw new NotSupportedException();
    }
}
