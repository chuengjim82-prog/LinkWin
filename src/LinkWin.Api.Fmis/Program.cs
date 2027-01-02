using FluentValidation;
using LinkWin.Api.Shared.Extensions;
using LinkWin.Api.Shared.Logging;
using LinkWin.Api.Shared.Middlewares;
using LinkWin.Api.Shared.Services;
using LinkWin.Repository;
using LinkWin.Repo.Fmis.Bzss;
using Microsoft.Data.SqlClient;
using LinkWin.Service;
using LinkWin.Serv.Fmis.Bzss;
using Mapster;
using Serilog;

var builder = WebApplication.CreateBuilder(args);

builder.Host.UseSerilog((ctx, lc) => lc.ReadFrom.Configuration(ctx.Configuration));

var config = builder.Configuration;
// 本机开发沿用已有 SQL 实例与签名配置，发布环境独立配置。
if (builder.Environment.IsDevelopment() && Directory.Exists(Path.Combine(builder.Environment.ContentRootPath, "../LinkWin.Api.Bzss")))
{
    var local = new ConfigurationBuilder()
        .SetBasePath(Path.GetFullPath("../LinkWin.Api.Bzss", builder.Environment.ContentRootPath))
        .AddJsonFile("appsettings.json", optional: true)
        .AddJsonFile("appsettings.Development.json", optional: true)
        .Build();
    if (string.IsNullOrWhiteSpace(config["Db:Fmis"]) && local["Db:Bzss"] is string db)
        config["Db:Fmis"] = new SqlConnectionStringBuilder(db) { InitialCatalog = "LinkWinFmis" }.ConnectionString;
    if (string.IsNullOrWhiteSpace(config["Jwt:SecretKey"]))
        config["Jwt:SecretKey"] = local["Jwt:SecretKey"];
}
builder.Services.AddLinkWinDatabase(config, DbKeys.Fmis);
builder.Services.AddLanguages<LinkWin.Service.Localization.LanguageResourceService>(config, DbKeys.Fmis);

builder.Services.AddHttpContextAccessor();
builder.Services.AddLinkWinLogs(config, DbKeys.Fmis);
builder.Services.AddScoped<ICurrentUser, CurrentUserAccessor>();
builder.Services.AddScoped<ICreatorScope, CreatorScope>();

builder.Services.AddLinkWinRepositories(typeof(AccountFundRepository).Assembly);
builder.Services.AddLinkWinServices(typeof(AccountFundService).Assembly);
builder.Services.AddMapster();
builder.Services.AddValidatorsFromAssemblyContaining<Program>();

builder.Services.AddLinkWinControllers();
builder.Services.AddLinkWinAuthentication(config);
builder.Services.AddAuthorization();
builder.Services.AddLinkWinSsoClient();
builder.Services.AddLinkWinCors(config);
builder.Services.AddLinkWinSwagger("LinkWin.Api.Fmis");
builder.Services.AddLinkWinHealthChecks(config, DbKeys.Fmis);

var app = builder.Build();

app.UseLinkWinMiddlewares();

app.UseLinkWinSwagger();

app.UseAuthentication();
app.UseMiddleware<SessionValidationMiddleware>();
app.Use(async (ctx, next) =>
{
    if (ctx.User.Identity?.IsAuthenticated == true && ctx.User.FindFirst("app")?.Value != "FMIS")
    {
        ctx.Response.StatusCode = StatusCodes.Status403Forbidden;
        return;
    }
    await next();
});
app.UseAuthorization();
app.MapControllers();
app.MapHealthChecks("/health");

Log.Information("LinkWin.Api.Fmis starting on {Url}", "http://localhost:6605");
app.Run();

public partial class Program { }
