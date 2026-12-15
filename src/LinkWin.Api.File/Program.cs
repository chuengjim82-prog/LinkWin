using System.IdentityModel.Tokens.Jwt;
using System.Text;
using FreeSql;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using LinkWin.Api.Shared.Filters;
using LinkWin.Api.Shared.Logging;
using LinkWin.Api.File.Infrastructure;
using LinkWin.Api.Shared.Middlewares;
using LinkWin.Api.File.Services;
using LinkWin.Repository;
using LinkWin.Repo.File;
using LinkWin.Serv.File;
using Serilog;

JwtSecurityTokenHandler.DefaultInboundClaimTypeMap.Clear();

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

var connection = builder.Configuration["Db:File"]
    ?? throw new InvalidOperationException("缺少 Db:File 连接串");

builder.Services.AddSingleton<IFreeSql>(sp =>
    FreeSqlFactory.Create(sp.GetRequiredService<IConfiguration>(), "File", DbKeys.File));

var storage = builder.Configuration.GetSection("Storage").Get<StorageOptions>() ?? new StorageOptions();
var storageRoot = storage.Root;
if (!Path.IsPathRooted(storageRoot))
    storageRoot = Path.Combine(builder.Environment.ContentRootPath, string.IsNullOrWhiteSpace(storageRoot) ? "storage" : storageRoot);
var objectStore = RoutingObjectStore.Create(storageRoot, storage);
builder.Services.AddSingleton<IObjectStore>(objectStore);
builder.Services.AddHttpContextAccessor();
builder.Services.AddLinkWinLogs(builder.Configuration, "File");
builder.Services.AddScoped<ICurrentOperator, CurrentOperator>();
builder.Services.AddScoped<FileRepository>();
builder.Services.AddScoped<IBucketService, BucketService>();
builder.Services.AddScoped<IFileAreaService, FileAreaService>();
builder.Services.AddScoped<FileService>();
builder.Services.AddScoped<IFileService>(sp => sp.GetRequiredService<FileService>());
builder.Services.AddScoped<IChunkedUploadService, ChunkedUploadService>();

builder.Services.Configure<Microsoft.AspNetCore.Http.Features.FormOptions>(options =>
{
    options.MultipartBodyLengthLimit = 128 * 1024 * 1024;
});
builder.WebHost.ConfigureKestrel(options =>
{
    options.Limits.MaxRequestBodySize = 128 * 1024 * 1024;
});

builder.Services.AddControllers(options => options.Filters.Add<ApiResultFilter>())
    .AddJsonOptions(options => options.JsonSerializerOptions.Converters.Add(new UtcDateTimeConverter()));

var jwt = builder.Configuration.GetSection("Jwt");
var jwtKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt["SecretKey"]!));
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwt["Issuer"],
            ValidateAudience = true,
            ValidAudience = jwt["Audience"],
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = jwtKey,
            NameClaimType = "nic"
        };
    });
builder.Services.AddAuthorization();
builder.Services.AddHttpClient("sso", c => c.Timeout = TimeSpan.FromSeconds(6))
    .ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { UseCookies = false, AllowAutoRedirect = false });

builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.WithOrigins(builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [])
        .AllowAnyHeader()
        .AllowAnyMethod()));
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c => c.SwaggerDoc("v1", new() { Title = "LinkWin.Api.File", Version = "v1" }));
builder.Services.AddHealthChecks().AddSqlServer(connection, name: "LwFile");

var app = builder.Build();
app.UseMiddleware<AccessLogMiddleware>();
app.UseMiddleware<GlobalExceptionMiddleware>();
app.UseCors();
app.UseAuthentication();
app.UseMiddleware<SessionValidationMiddleware>();
app.UseAuthorization();
if (builder.Configuration.GetValue<bool>("Swagger:Enabled"))
{
    app.UseSwagger();
    app.UseSwaggerUI();
}
app.MapControllers().RequireAuthorization();
app.MapHealthChecks("/health");
Log.Information("对象存储: {Summary}", objectStore.Summary);
Log.Information("LinkWin.Api.File starting on {Url}", "http://localhost:6604");
app.Run();
