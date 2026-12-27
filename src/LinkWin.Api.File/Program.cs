using LinkWin.Api.File.BackgroundServices;
using LinkWin.Api.Shared.BackgroundJobs;
using LinkWin.Api.Shared.Extensions;
using LinkWin.Api.Shared.Logging;
using LinkWin.Api.File.Infrastructure;
using LinkWin.Api.Shared.Middlewares;
using LinkWin.Api.File.Services;
using LinkWin.Repository;
using LinkWin.Repo.File;
using LinkWin.Serv.File;
using Serilog;

var builder = WebApplication.CreateBuilder(args);
// IIS 工作进程的当前目录是 System32。相对路径 logs\ 会写到那里并因权限失败，进程直接退出，站点返回 500.30。
Directory.SetCurrentDirectory(builder.Environment.ContentRootPath);
builder.Host.UseSerilog((ctx, lc) =>
{
    lc.ReadFrom.Configuration(ctx.Configuration);
    var logDir = Path.Combine(ctx.HostingEnvironment.ContentRootPath, "logs");
    try
    {
        Directory.CreateDirectory(logDir);
        var probe = Path.Combine(logDir, ".write-probe");
        File.WriteAllText(probe, "ok");
        File.Delete(probe);
        lc.WriteTo.File(
            Path.Combine(logDir, "linkwin-file-.log"),
            rollingInterval: RollingInterval.Day,
            retainedFileCountLimit: 14);
    }
    catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
    {
        Console.Error.WriteLine($"文件日志未启用: {ex.Message}");
    }
});

var config = builder.Configuration;
builder.Services.AddLinkWinDatabase(config, DbKeys.File);

var storage = builder.Configuration.GetSection("Storage").Get<StorageOptions>() ?? new StorageOptions();
var storageRoot = storage.Root;
if (!Path.IsPathRooted(storageRoot))
    storageRoot = Path.Combine(builder.Environment.ContentRootPath, string.IsNullOrWhiteSpace(storageRoot) ? "storage" : storageRoot);
var objectStore = RoutingObjectStore.Create(storageRoot, storage);
builder.Services.AddSingleton<IObjectStore>(objectStore);
builder.Services.AddHttpContextAccessor();
builder.Services.AddLinkWinLogs(config, DbKeys.File);
builder.Services.AddScoped<ICurrentOperator, CurrentOperator>();
builder.Services.AddScoped<IBucketRepository, BucketRepository>();
builder.Services.AddScoped<IFileAreaRepository, FileAreaRepository>();
builder.Services.AddScoped<IFileRepository, FileRepository>();
builder.Services.AddScoped<IUploadRepository, UploadRepository>();
builder.Services.AddScoped<IBucketService, BucketService>();
builder.Services.AddScoped<IFileAreaService, FileAreaService>();
builder.Services.AddScoped<FileService>();
builder.Services.AddScoped<IFileService>(sp => sp.GetRequiredService<FileService>());
builder.Services.AddScoped<IChunkedUploadService, ChunkedUploadService>();
builder.Services.AddRecurringJob<FileDeleteJob>(config, "FileDelete", intervalSeconds: 60);
builder.Services.AddRecurringJob<UploadCleanupJob>(config, "UploadCleanup", intervalSeconds: 1800);

builder.Services.Configure<Microsoft.AspNetCore.Http.Features.FormOptions>(options =>
{
    options.MultipartBodyLengthLimit = 128 * 1024 * 1024;
});
builder.WebHost.ConfigureKestrel(options =>
{
    options.Limits.MaxRequestBodySize = 128 * 1024 * 1024;
});

builder.Services.AddLinkWinControllers(validate: false)
    .AddJsonOptions(options => options.JsonSerializerOptions.Converters.Add(new UtcDateTimeConverter()));

builder.Services.AddLinkWinAuthentication(config, roleClaim: null);
builder.Services.AddAuthorization();
builder.Services.AddLinkWinSsoClient();
builder.Services.AddLinkWinCors(config, allowCredentials: false);
builder.Services.AddLinkWinSwagger("LinkWin.Api.File", bearer: false);
builder.Services.AddLinkWinHealthChecks(config, DbKeys.File);

var app = builder.Build();
UploadBufferDirectory.Configure(storageRoot, app.Logger);
app.UseLinkWinMiddlewares();
app.UseAuthentication();
app.UseMiddleware<SessionValidationMiddleware>();
app.UseAuthorization();
app.UseLinkWinSwagger();
app.MapControllers().RequireAuthorization();
app.MapHealthChecks("/health");
Log.Information("对象存储: {Summary}", objectStore.Summary);
Log.Information("文件服务模块版本: {ModuleId}", typeof(FileService).Module.ModuleVersionId);
Log.Information("LinkWin.Api.File starting on {Url}", "http://localhost:6604");
app.Run();
