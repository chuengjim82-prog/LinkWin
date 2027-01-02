using System.IdentityModel.Tokens.Jwt;
using LinkWin.Api.Gateway;
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Ocelot.DependencyInjection;
using Ocelot.Middleware;

JwtSecurityTokenHandler.DefaultInboundClaimTypeMap.Clear();

var builder = WebApplication.CreateBuilder(args);

builder.Configuration.AddJsonFile("ocelot.json", optional: false, reloadOnChange: true);

builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontends", policy =>
    {
        policy.WithOrigins(builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [])
            .AllowCredentials()
            .AllowAnyMethod()
            .AllowAnyHeader();
    });
});

builder.Services.Configure<GatewayAuthenticationOptions>(
    builder.Configuration.GetSection("GatewayAuthentication"));

var jwt = builder.Configuration.GetSection("Jwt");
var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt["SecretKey"]!));
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(o =>
    {
        o.MapInboundClaims = false;
        o.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwt["Issuer"],
            ValidateAudience = true,
            ValidAudience = jwt["Audience"],
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = key,
            NameClaimType = "nic",
            RoleClaimType = "role"
        };
    });
builder.Services.AddAuthorization();

builder.Services.AddOcelot(builder.Configuration);
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

app.UseRouting();
app.Use(async (context,next) =>
{
    var id = Guid.NewGuid().ToString("N");
    context.Request.Headers["X-LinkWin-Trace"] = id;
    context.Request.Headers["X-LinkWin-Client"] = context.Connection.RemoteIpAddress?.ToString();
    context.Response.Headers["X-LinkWin-Trace"] = id;
    await next();
});
app.UseCors("Frontends");
app.UseAuthentication();
app.UseMiddleware<GatewayJwtEnforcementMiddleware>();

app.UseSwaggerUI(c =>
{
    c.SwaggerEndpoint("/base/swagger/v1/swagger.json", "Base API");
    c.SwaggerEndpoint("/bzss/swagger/v1/swagger.json", "Bzss API");
    c.SwaggerEndpoint("/fmis/swagger/v1/swagger.json", "Fmis API");
    c.SwaggerEndpoint("/docs/swagger/v1/swagger.json", "Docs API");
    c.SwaggerEndpoint("/file/swagger/v1/swagger.json", "File API");
    c.RoutePrefix = "swagger";
});

await app.UseOcelot();

app.Run();
