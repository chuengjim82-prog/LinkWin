using LinkWin.Api.Docs.Infrastructure;
using LinkWin.Api.Shared.BackgroundJobs;
using LinkWin.Api.Docs.BackgroundServices;
using LinkWin.Api.Docs.Ai;
using LinkWin.Serv.Docs.Ai;
using Microsoft.AspNetCore.DataProtection;
using LinkWin.Api.Shared.Extensions;
using LinkWin.Api.Shared.Logging;
using LinkWin.Api.Shared.Middlewares;
using LinkWin.Repo.Docs.Doc;
using LinkWin.Repo.Docs.OcrAi;
using LinkWin.Repository;
using LinkWin.Serv.Docs.Doc;
using Serilog;

var startup = new WebApplicationOptions { Args = args };
#if DEBUG
// Visual Studio 直接启动项目输出时可能未传入启动配置。仅在本地源码目录下补齐默认环境。
if (string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("DOTNET_ENVIRONMENT")) &&
    string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT")) &&
    !args.Any(arg => arg.TrimStart('-', '/').Split('=')[0].Equals("environment", StringComparison.OrdinalIgnoreCase)) &&
    File.Exists(Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "LinkWin.Api.Docs.csproj")))
{
    startup = new WebApplicationOptions { Args = args, EnvironmentName = Environments.Development };
}
#endif
var builder = WebApplication.CreateBuilder(startup);
var config = builder.Configuration;
#if DEBUG
if (builder.Environment.IsDevelopment())
    LocalAuthentication.UseBaseJwt(config);
#endif
builder.Host.UseSerilog((ctx, log) => log.ReadFrom.Configuration(ctx.Configuration).WriteTo.Console());
builder.Services.AddLinkWinDatabase(config, DbKeys.Docs);
builder.Services.AddLinkWinLogs(config, DbKeys.Docs);
builder.Services.AddLinkWinHealthChecks(config, DbKeys.Docs);
builder.Services.AddHttpContextAccessor();
builder.Services.AddDataProtection().SetApplicationName("LinkWin.Api.Docs");
builder.Services.AddScoped<IRecognitionPipeline, RecognitionPipeline>();
builder.Services.AddSingleton<IDocumentSchema, BillSchema>();
builder.Services.AddSingleton<IDocumentSchema, InvoiceSchema>();
builder.Services.AddScoped<ICurrentUser, LinkWin.Api.Shared.Services.CurrentUserAccessor>();
builder.Services.AddSingleton<ProviderAccess>();
builder.Services.AddSingleton<IProviderAccess>(sp => sp.GetRequiredService<ProviderAccess>());
builder.Services.AddSingleton<IVisionProvider, OpenAiVisionProvider>();
builder.Services.AddSingleton<DocumentRenderer>();
builder.Services.AddHttpClient("vision", client =>
{
    client.Timeout = TimeSpan.FromSeconds(120);
    client.MaxResponseContentBufferSize = 2 * 1024 * 1024;
}).ConfigurePrimaryHttpMessageHandler(() => new SocketsHttpHandler
{
    UseCookies = false, AllowAutoRedirect = false, UseProxy = false,
    ConnectCallback = (context, ct) => ProviderAccess.Connect(context, builder.Environment.IsDevelopment(), ct)
});
builder.Services.AddHttpClient("file", client =>
{
    client.BaseAddress = new Uri(config["FileService:BaseUrl"]!);
    client.Timeout = TimeSpan.FromSeconds(30);
    client.MaxResponseContentBufferSize = DocumentRenderer.MaxBytes;
}).ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { UseCookies = false, AllowAutoRedirect = false });
builder.Services.AddScoped<IRecognitionSource, RecognitionSource>();
builder.Services.AddScoped<IRecognitionRepository, RecognitionRepository>();
builder.Services.AddScoped<IAiUsageRepository, AiUsageRepository>();
builder.Services.AddScoped<IRecognitionQueue, RecognitionQueue>();
builder.Services.AddRecurringJob<RecognitionJob>(config, "Recognition", intervalSeconds: 5, batchSize: 2);
builder.Services.AddScoped<LinkWin.Serv.Docs.OcrAi.CarrierDiscovery>();
builder.Services.AddScoped<IProfileRepository, ProfileRepository>();
builder.Services.AddScoped<LinkWin.Serv.Docs.OcrAi.ProfileService>();
builder.Services.AddScoped<IRecognitionService, RecognitionService>();
builder.Services.AddLinkWinControllers();
builder.Services.AddLinkWinAuthentication(config);
builder.Services.AddAuthorization(options => options.AddPolicy("DocsAdmin", policy =>
    policy.RequireAuthenticatedUser().RequireClaim("app", "BASE")));
builder.Services.AddScoped<IOcrAiAdminRepository, OcrAiAdminRepository>();
builder.Services.AddScoped<LinkWin.Serv.Docs.OcrAi.IOcrAiAdminService, LinkWin.Serv.Docs.OcrAi.OcrAiAdminService>();
builder.Services.AddLinkWinSsoClient();
builder.Services.AddHttpClient("order", client =>
{
    client.BaseAddress = new Uri(config["Sources:Order:BaseUrl"]!);
    client.Timeout = TimeSpan.FromSeconds(10);
}).ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { UseCookies = false, AllowAutoRedirect = false });
builder.Services.AddLinkWinCors(config, allowCredentials: false);
builder.Services.AddLinkWinSwagger("LinkWin.Api.Docs");

var app = builder.Build();
if (args is ["--migrate-ai-provider"] or ["--verify-ai-provider"])
{
    await using var scope = app.Services.CreateAsyncScope();
    await ProviderMigration.RunAsync(scope.ServiceProvider, config, args[0]=="--migrate-ai-provider");
    return;
}
// 仅回查指定的历史成功任务，不启动识别队列或访问模型。
if (args is ["--discover-carrier", var value] && int.TryParse(value, out var recognitionId) && recognitionId > 0)
{
    await using var scope = app.Services.CreateAsyncScope();
    var discovery = scope.ServiceProvider.GetRequiredService<LinkWin.Serv.Docs.OcrAi.CarrierDiscovery>();
    var id = await discovery.DiscoverAsync(recognitionId, CancellationToken.None);
    Console.WriteLine($"CreatedProfileId={id}");
    return;
}
app.UseLinkWinMiddlewares();
app.UseLinkWinSwagger();
app.UseAuthentication();
app.UseMiddleware<SessionValidationMiddleware>();
app.UseAuthorization();
app.MapControllers().RequireAuthorization();
app.MapHealthChecks("/health");
app.Run();
