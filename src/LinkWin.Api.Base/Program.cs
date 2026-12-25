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
builder.Services.AddLanguages<LinkWin.Service.Localization.LangTextService>(config, DbKeys.Base);

builder.Services.AddHttpContextAccessor();
builder.Services.AddLinkWinLogs(config, DbKeys.Base);
builder.Services.AddScoped<SsoSessions>();
builder.Services.AddScoped<LinkWin.Repo.Base.Base.CompanyScope>();
builder.Services.AddMemoryCache();
builder.Services.AddScoped<ICurrentUser, CurrentUserAccessor>();

builder.Services.AddLinkWinRepositories(typeof(UserRepository).Assembly);
builder.Services.AddLinkWinServices(typeof(UserService).Assembly);
builder.Services.AddLinkWinExcel();
builder.Services.AddMapster();

builder.Services.AddValidatorsFromAssemblyContaining<LoginDtoValidator>();

builder.Services.AddLinkWinControllers()
    .AddJsonOptions(o => LinkWin.Dtos.Base.Auth.AuthWriteDefaults.Configure(o.JsonSerializerOptions));
builder.Services.AddLinkWinLoginRateLimiter();
builder.Services.AddLinkWinAuthentication(config, SsoGuard.Validate);
builder.Services.AddAuthorization(options =>
{
    foreach (var policyName in new[] { "LanguageAdmin", "OptionAdmin", "ParameterAdmin", "OrganizationAdmin", "AccountAdmin" })
        options.AddPolicy(policyName, policy => policy.RequireAuthenticatedUser().RequireClaim("app", "BASE")
        .RequireAssertion(ctx => ctx.Resource is HttpContext http && http.Items["grants"] is List<AppGrant> grants
            && grants.Any(x => x.AppsCode == "BASE" && x.IsAdmin)));
    options.AddPolicy("LogsAdmin", policy =>
        policy.RequireAuthenticatedUser().RequireClaim("app", "BASE").RequireAssertion(ctx =>
            ctx.Resource is HttpContext http && http.Items["grants"] is List<AppGrant> grants && grants.Any(x => x.IsAdmin)));
});

builder.Services.AddLinkWinCors(config);
builder.Services.AddLinkWinSwagger("LinkWin.Api.Base");
builder.Services.AddLinkWinHealthChecks(config, DbKeys.Base);

var app = builder.Build();

app.UseLinkWinMiddlewares();

app.UseLinkWinSwagger();

app.UseRateLimiter();
app.UseAuthentication();
app.Use(SsoGuard.Authorize);
app.UseAuthorization();
app.Use(FunctionGuard.Check);
app.MapControllers();
app.MapHealthChecks("/health");

Log.Information("LinkWin.Api.Base starting on {Url}", "http://localhost:6602");
app.Run();

public partial class Program { }
