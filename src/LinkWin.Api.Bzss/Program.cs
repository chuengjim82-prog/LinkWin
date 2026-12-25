using FluentValidation;
using LinkWin.Api.Shared.Extensions;
using LinkWin.Api.Shared.Logging;
using LinkWin.Api.Shared.Middlewares;
using LinkWin.Api.Shared.Services;
using LinkWin.Repository;
using LinkWin.Repo.Base.Basc;
using LinkWin.Repo.Base.Base;
using LinkWin.Repo.Bzss.Base;
using Microsoft.Data.SqlClient;
using LinkWin.Service;
using LinkWin.Serv.Bzss.Base;
using Mapster;
using Serilog;

var builder = WebApplication.CreateBuilder(args);

builder.Host.UseSerilog((ctx, lc) => lc.ReadFrom.Configuration(ctx.Configuration));

var config = builder.Configuration;
builder.Services.AddLinkWinDatabase(config, DbKeys.Bzss);
// 未单独配置基础库时，沿用业务库所在实例和登录身份。
if (string.IsNullOrWhiteSpace(config["Db:Base"]))
    config["Db:Base"] = new SqlConnectionStringBuilder(config["Db:Bzss"]) { InitialCatalog = "LinkWinBase" }.ConnectionString;
builder.Services.AddLinkWinDatabase(config, DbKeys.Base);
builder.Services.AddScoped<ICodexRepository, CodexRepository>();
builder.Services.AddScoped<ICurrencyRepository, CurrencyRepository>();
builder.Services.AddLanguages<LinkWin.Service.Localization.LangTextService>(config, DbKeys.Bzss);

builder.Services.AddHttpContextAccessor();
builder.Services.AddLinkWinLogs(config, DbKeys.Bzss);
builder.Services.AddScoped<ICurrentUser, CurrentUserAccessor>();
builder.Services.AddScoped<ICreatorScope, CreatorScope>();

builder.Services.AddLinkWinRepositories(typeof(CsReceiverRepository).Assembly);
builder.Services.AddLinkWinServices(typeof(CsReceiverService).Assembly);
builder.Services.AddMapster();
builder.Services.AddValidatorsFromAssemblyContaining<Program>();

builder.Services.AddLinkWinControllers();
builder.Services.AddLinkWinAuthentication(config);
builder.Services.AddAuthorization();
builder.Services.AddLinkWinSsoClient();
builder.Services.AddLinkWinCors(config);
builder.Services.AddLinkWinSwagger("LinkWin.Api.Bzss", SwaggerSchemaId);
builder.Services.AddLinkWinHealthChecks(config, DbKeys.Bzss);

var app = builder.Build();

app.UseLinkWinMiddlewares();

app.UseLinkWinSwagger();

app.UseAuthentication();
app.UseMiddleware<SessionValidationMiddleware>();
app.Use(async (ctx, next) =>
{
    // 业务库 /api/base 使用 BZSS 角色。跨应用共享的国家、城市和币种由 Base API 提供。
    if (ctx.User.Identity?.IsAuthenticated == true && ctx.User.FindFirst("app")?.Value != "BZSS"
        && !ctx.Request.Path.StartsWithSegments("/api/basc"))
    {
        ctx.Response.StatusCode = StatusCodes.Status403Forbidden;
        return;
    }
    await next();
});
app.UseAuthorization();
app.MapControllers();
app.MapHealthChecks("/health");

Log.Information("LinkWin.Api.Bzss starting on {Url}", "http://localhost:6603");
app.Run();

static string SwaggerSchemaId(Type type)
{
    if (type.IsGenericType)
    {
        var args = string.Concat(type.GetGenericArguments().Select(SwaggerSchemaId));
        return args + type.Name.Split('`')[0];
    }

    var name = type.Name.Replace("[]", "Array");
    var marker = type.Namespace?.Split('.').LastOrDefault();
    return marker is "FinsCg" or "FinsXs" or "Basc" ? marker + name : name;
}

public partial class Program { }
