using System.IdentityModel.Tokens.Jwt;
using System.Text;
using FluentValidation;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using LinkWin.Api.Shared.Filters;
using LinkWin.Api.Shared.Logging;
using LinkWin.Api.Shared.Middlewares;
using LinkWin.Api.Shared.Services;
using LinkWin.Repository;
using LinkWin.Repo.Bzss.Basc;
using LinkWin.Service;
using LinkWin.Serv.Bzss.Basc;
using Mapster;
using Serilog;

JwtSecurityTokenHandler.DefaultInboundClaimTypeMap.Clear();

var builder = WebApplication.CreateBuilder(args);

builder.Host.UseSerilog((ctx, lc) => lc.ReadFrom.Configuration(ctx.Configuration));

var connection = builder.Configuration["Db:Bzss"]
    ?? throw new InvalidOperationException("缺少 Db:Bzss 连接串");

builder.Services.AddKeyedSingleton<IFreeSql>(DbKeys.Bzss, (sp, _) =>
    FreeSqlFactory.Create(sp.GetRequiredService<IConfiguration>(), "Bzss", DbKeys.Bzss));

builder.Services.AddHttpContextAccessor();
builder.Services.AddLinkWinLogs(builder.Configuration, "Bzss");
builder.Services.AddScoped<ICurrentUser, CurrentUserAccessor>();

builder.Services.AddLinkWinRepositories(typeof(OptionKindRepository).Assembly);
builder.Services.AddLinkWinServices(typeof(OptionKindService).Assembly);
builder.Services.AddMapster();
builder.Services.AddValidatorsFromAssemblyContaining<Program>();

builder.Services.AddControllers(opt =>
{
    opt.Filters.Add<FluentValidationActionFilter>();
    opt.Filters.Add<ApiResultFilter>();
});

var jwt = builder.Configuration.GetSection("Jwt");
var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt["SecretKey"]!));
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(o =>
    {
        o.MapInboundClaims = false;
        o.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true, ValidIssuer = jwt["Issuer"],
            ValidateAudience = true, ValidAudience = jwt["Audience"],
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true, IssuerSigningKey = key,
            NameClaimType = "nic", RoleClaimType = "role"
        };
    });
builder.Services.AddAuthorization();
builder.Services.AddHttpClient("sso", c => c.Timeout = TimeSpan.FromSeconds(6))
    .ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { UseCookies = false, AllowAutoRedirect = false });

builder.Services.AddCors(o => o.AddDefaultPolicy(p => p
    .WithOrigins(builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? Array.Empty<string>())
    .AllowAnyHeader().AllowAnyMethod().AllowCredentials()));

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new() { Title = "LinkWin.Api.Bzss", Version = "v1" });
    // FinsCg and FinsXs share DTO names; the default SchemaId collides and swagger.json fails.
    c.CustomSchemaIds(SwaggerSchemaId);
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
    .AddSqlServer(builder.Configuration["Db:Bzss"]!, name: "LwBzss");

var app = builder.Build();

app.UseMiddleware<AccessLogMiddleware>();
app.UseMiddleware<GlobalExceptionMiddleware>();
app.UseCors();

if (builder.Configuration.GetValue<bool>("Swagger:Enabled"))
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseAuthentication();
app.UseMiddleware<SessionValidationMiddleware>();
app.Use(async (ctx, next) =>
{
    // Base uses shared master data under /api/base and /api/basc.
    if (ctx.User.Identity?.IsAuthenticated == true && ctx.User.FindFirst("app")?.Value != "BZSS"
        && !ctx.Request.Path.StartsWithSegments("/api/base") && !ctx.Request.Path.StartsWithSegments("/api/basc"))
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
