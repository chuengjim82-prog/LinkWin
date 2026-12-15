using System.IdentityModel.Tokens.Jwt;
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;

namespace LinkWin.Api.Shared.Extensions;

public static class AuthenticationExtensions
{
    public static IServiceCollection AddLinkWinAuthentication(this IServiceCollection services,
        IConfiguration config, Func<TokenValidatedContext, Task>? onValidated = null, string? roleClaim = "role")
    {
        JwtSecurityTokenHandler.DefaultInboundClaimTypeMap.Clear();
        var jwt = config.GetSection("Jwt");
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwt["SecretKey"]!));
        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(options =>
        {
            options.MapInboundClaims = false;
            if (onValidated != null) options.Events = new JwtBearerEvents { OnTokenValidated = onValidated };
            options.TokenValidationParameters = new TokenValidationParameters
            {
                ValidateIssuer = true, ValidIssuer = jwt["Issuer"],
                ValidateAudience = true, ValidAudience = jwt["Audience"],
                ValidateLifetime = true, ValidateIssuerSigningKey = true,
                IssuerSigningKey = key, NameClaimType = "nic"
            };
            if (roleClaim != null) options.TokenValidationParameters.RoleClaimType = roleClaim;
        });
        return services;
    }

    public static IServiceCollection AddLinkWinSsoClient(this IServiceCollection services)
    {
        services.AddHttpClient("sso", c => c.Timeout = TimeSpan.FromSeconds(6))
            .ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { UseCookies = false, AllowAutoRedirect = false });
        return services;
    }
}
