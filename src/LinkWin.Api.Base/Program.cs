using FluentValidation;
using LinkWin.Api.Shared.Extensions;
using LinkWin.Api.Shared.Logging;
using LinkWin.Api.Base.Infrastructure;
using LinkWin.Api.Shared.Services;
using LinkWin.Api.Base.Validators;
using LinkWin.Repository;
using LinkWin.Repo.Base.Auth;
using LinkWin.Excel;
using LinkWin.Service;
using LinkWin.Serv.Base.Auth;
using Mapster;
using Serilog;

var builder = WebApplication.CreateBuilder(args);

builder.Host.UseSerilog((ctx, lc) => lc.ReadFrom.Configuration(ctx.Configuration));

var config = builder.Configuration;
builder.Services.AddLinkWinDatabase(config, DbKeys.Base);
builder.Services.AddLanguages<LinkWin.Service.Localization.LanguageResourceService>(config, DbKeys.Base);

builder.Services.AddHttpContextAccessor();
builder.Services.AddLinkWinLogs(config, DbKeys.Base);
builder.Services.AddScoped<SsoSessions>();
builder.Services.AddScoped<LinkWin.Repo.Base.Basc.CompanyScope>();
builder.Services.AddScoped<LinkWin.Repo.Base.Basc.OptionScope>();
builder.Services.AddMemoryCache();
builder.Services.AddScoped<LinkWin.Repo.Base.Jobs.JobRepository>();
builder.Services.AddScoped<ICurrentUser, CurrentUserAccessor>();

builder.Services.AddLinkWinRepositories(typeof(UserRepository).Assembly);
builder.Services.AddLinkWinServices(typeof(UserService).Assembly);
builder.Services.AddScoped<IExcelExportService>(services =>
{
    var http = services.GetRequiredService<IHttpContextAccessor>().HttpContext;
    var device = http?.Request.Headers["X-LinkWin-TimeZone"].FirstOrDefault();
    var profile = (http?.Items["grants"] as List<AppGrant>)?.FirstOrDefault();
    return new ExcelExportService(LinkWin.Core.Localization.DisplayTimeZone.Resolve(profile?.TimeZone ?? device));
});
builder.Services.AddLinkWinExcel();
builder.Services.AddMapster();

builder.Services.AddValidatorsFromAssemblyContaining<LoginDtoValidator>();

builder.Services.AddLinkWinControllers()
    .AddJsonOptions(o => LinkWin.Dtos.Base.Auth.AuthWriteDefaults.Configure(o.JsonSerializerOptions));
builder.Services.AddLinkWinLoginRateLimiter();
builder.Services.AddLinkWinAuthentication(config, SsoGuard.Validate);
builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("OptionAdmin", policy => policy.RequireAuthenticatedUser().RequireClaim("app", "BASE", "BZSS")
        .RequireAssertion(ctx => ctx.Resource is HttpContext http && FunctionGuard.CanManageOptions(http)));
    foreach (var policyName in new[] { "LanguageAdmin", "ParameterAdmin", "OrganizationAdmin", "AccountAdmin", "LogsAdmin", "JobsAdmin", "MessageAdmin" })
        options.AddPolicy(policyName, policy => policy.RequireAuthenticatedUser().RequireClaim("app", "BASE")
        .RequireAssertion(ctx => ctx.Resource is HttpContext http && FunctionGuard.CanManage(http)));
});

builder.Services.AddLinkWinCors(config);
builder.Services.AddHttpClient("permission-catalog", client =>
{
    client.Timeout = TimeSpan.FromSeconds(4);
    client.MaxResponseContentBufferSize = 8 * 1024 * 1024;
}).ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect = false, UseCookies = false });
builder.Services.AddLinkWinSwagger("LinkWin.Api.Base");
builder.Services.AddLinkWinHealthChecks(config, DbKeys.Base);

var app = builder.Build();

app.UseLinkWinMiddlewares();

app.UseLinkWinSwagger();

app.UseRateLimiter();
app.UseAuthentication();
app.Use(SsoGuard.Authorize);
app.Use(FunctionGuard.Check);
app.UseAuthorization();
app.MapControllers();
app.MapHealthChecks("/health");

Log.Information("LinkWin.Api.Base starting on {Url}", "http://localhost:6602");
app.Run();

public partial class Program { }
