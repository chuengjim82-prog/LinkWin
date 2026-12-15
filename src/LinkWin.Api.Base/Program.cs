using System.IdentityModel.Tokens.Jwt;
using System.Text;
using FluentValidation;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using LinkWin.Api.Shared.Filters;
using LinkWin.Api.Shared.Logging;
using LinkWin.Api.Base.Infrastructure;
using LinkWin.Api.Shared.Middlewares;
using LinkWin.Api.Shared.Services;
using LinkWin.Api.Base.Validators;
using LinkWin.Repository;
using LinkWin.Repo.Base.Auth;
using LinkWin.Service;
using LinkWin.Serv.Base.Auth;
using Mapster;
using Serilog;

JwtSecurityTokenHandler.DefaultInboundClaimTypeMap.Clear();

var builder = WebApplication.CreateBuilder(args);

builder.Host.UseSerilog((ctx, lc) => lc.ReadFrom.Configuration(ctx.Configuration));

builder.Services.AddKeyedSingleton<IFreeSql>(DbKeys.Base, (sp, _) =>
    FreeSqlFactory.Create(sp.GetRequiredService<IConfiguration>(), "Base", DbKeys.Base));

builder.Services.AddHttpContextAccessor();
builder.Services.AddLinkWinLogs(builder.Configuration, "Base");
builder.Services.AddScoped<SsoSessions>();
builder.Services.AddMemoryCache();
builder.Services.AddScoped<ICurrentUser, CurrentUserAccessor>();

builder.Services.AddLinkWinRepositories(typeof(UserRepository).Assembly);
builder.Services.AddLinkWinServices(typeof(UserService).Assembly);
builder.Services.AddLinkWinServices(typeof(IService).Assembly);
builder.Services.AddMapster();

builder.Services.AddValidatorsFromAssemblyContaining<LoginDtoValidator>();

builder.Services.AddControllers(opt =>
{
    opt.Filters.Add<FluentValidationActionFilter>();
    opt.Filters.Add<ApiResultFilter>();
});

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddFixedWindowLimiter("login", opt =>
    {
        opt.Window = TimeSpan.FromMinutes(1);
        opt.PermitLimit = 10;
        opt.QueueLimit = 0;
    });
});

var jwt = builder.Configuration.GetSection("Jwt");
var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt["SecretKey"]!));
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(o =>
    {
        o.MapInboundClaims = false;
        o.Events = new JwtBearerEvents { OnTokenValidated = SsoGuard.Validate };
        o.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true, ValidIssuer = jwt["Issuer"],
            ValidateAudience = true, ValidAudience = jwt["Audience"],
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true, IssuerSigningKey = key,
            NameClaimType = "nic", RoleClaimType = "role"
        };
    });
builder.Services.AddAuthorization(options => options.AddPolicy("LogsAdmin", policy =>
    policy.RequireAuthenticatedUser().RequireClaim("app", "BASE").RequireAssertion(ctx =>
        ctx.Resource is HttpContext http && http.Items["grants"] is List<AppGrant> grants && grants.Any(x => x.IsAdmin))));

builder.Services.AddCors(o => o.AddDefaultPolicy(p => p
    .WithOrigins(builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? Array.Empty<string>())
    .AllowAnyHeader().AllowAnyMethod().AllowCredentials()));

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new() { Title = "LinkWin.Api.Base", Version = "v1" });
    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT"
    });
    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        { new OpenApiSecurityScheme { Reference = new OpenApiReference { Id = "Bearer", Type = ReferenceType.SecurityScheme } }, Array.Empty<string>() }
    });
});

builder.Services.AddHealthChecks()
    .AddSqlServer(builder.Configuration["Db:Base"]!, name: "LwBase");

var app = builder.Build();

app.UseMiddleware<AccessLogMiddleware>();
app.UseMiddleware<GlobalExceptionMiddleware>();
app.UseCors();

if (builder.Configuration.GetValue<bool>("Swagger:Enabled"))
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseRateLimiter();
app.UseAuthentication();
app.Use(SsoGuard.Authorize);
app.UseAuthorization();
app.MapControllers();
app.MapHealthChecks("/health");

////// 种子数据必须在开始监听之后执行。写在 app.Run() 之前时，数据库连不上会卡住十几秒，
////// Kestrel 还没绑定端口，Visual Studio 就会报「无法连接到 Web 服务器」。
////if (app.Environment.IsDevelopment())
////{
////    app.Lifetime.ApplicationStarted.Register(() =>
////    {
////        _ = Task.Run(async () =>
////        {
////            try
////            {
////                await DevDataSeeder.SeedAsync(app.Services);
////            }
////            catch (Exception ex)
////            {
////                Log.Error(ex, "开发环境种子数据写入失败，API 仍会启动");
////            }
////        });
////    });
////}

Log.Information("LinkWin.Api.Base starting on {Url}", "http://localhost:6602");
app.Run();

public partial class Program { }
