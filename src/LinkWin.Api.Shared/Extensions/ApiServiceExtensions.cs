using LinkWin.Api.Shared.Filters;
using LinkWin.Repository;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.OpenApi.Models;

namespace LinkWin.Api.Shared.Extensions;

public static class ApiServiceExtensions
{
    public static IMvcBuilder AddLinkWinControllers(this IServiceCollection services, bool validate = true) =>
        services.AddControllers(options =>
        {
            if (validate) options.Filters.Add<FluentValidationActionFilter>();
            options.Filters.Add<ApiResultFilter>();
        });

    public static IServiceCollection AddLinkWinCors(this IServiceCollection services, IConfiguration config,
        bool allowCredentials = true) =>
        services.AddCors(options => options.AddDefaultPolicy(policy =>
        {
            policy.WithOrigins(config.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [])
                .AllowAnyHeader().AllowAnyMethod();
            if (allowCredentials) policy.AllowCredentials();
        }));

    public static IServiceCollection AddLinkWinSwagger(this IServiceCollection services, string title,
        Func<Type, string>? schemaId = null, bool bearer = true)
    {
        services.AddEndpointsApiExplorer();
        return services.AddSwaggerGen(options =>
        {
            options.SwaggerDoc("v1", new() { Title = title, Version = "v1" });
            if (schemaId != null) options.CustomSchemaIds(schemaId);
            if (!bearer) return;
            options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
            {
                Name = "Authorization", Type = SecuritySchemeType.Http, Scheme = "bearer", BearerFormat = "JWT"
            });
            options.AddSecurityRequirement(new OpenApiSecurityRequirement
            {
                { new OpenApiSecurityScheme { Reference = new OpenApiReference { Id = "Bearer", Type = ReferenceType.SecurityScheme } }, Array.Empty<string>() }
            });
        });
    }

    public static IHealthChecksBuilder AddLinkWinHealthChecks(this IServiceCollection services,
        IConfiguration config, string dbKey) => services.AddHealthChecks()
        .AddSqlServer(DatabaseServiceCollectionExtensions.ResolveConnection(config, dbKey), name: dbKey);

    public static IServiceCollection AddLinkWinLoginRateLimiter(this IServiceCollection services) =>
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.AddFixedWindowLimiter("login", limit =>
            {
                limit.Window = TimeSpan.FromMinutes(1);
                limit.PermitLimit = 10;
                limit.QueueLimit = 0;
            });
        });
}
