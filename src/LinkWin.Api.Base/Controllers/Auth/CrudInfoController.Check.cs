using LinkWin.Repo.Base.Auth;
using LinkWin.Api.Base.Infrastructure;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Controllers;
using Microsoft.AspNetCore.Authorization;

namespace LinkWin.Api.Base.Controllers.Auth;

public partial class CrudInfoController
{
    [HttpGet("check")]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    public async Task<object> Check([FromServices] EndpointDataSource routes,
        [FromServices] IHttpClientFactory clients, [FromServices] IConfiguration config,
        [FromServices] IWebHostEnvironment environment, [FromServices] IPermissionRepository repository, CancellationToken ct)
    {
        var local = new HashSet<PermissionCheck.Route>();
        foreach (var endpoint in routes.Endpoints.OfType<RouteEndpoint>())
        {
            var action = endpoint.Metadata.GetMetadata<ControllerActionDescriptor>();
            if (action == null || action.ControllerName is "Login" or "Rbac" ||
                endpoint.Metadata.GetMetadata<IAllowAnonymous>() != null ||
                endpoint.RoutePattern.RawText is not string path) continue;
            foreach (var method in endpoint.Metadata.GetMetadata<IHttpMethodMetadata>()?.HttpMethods ?? [])
                local.Add(PermissionCheck.Route.From(method, path));
        }

        using var client = clients.CreateClient("permission-catalog");
        async Task<HashSet<PermissionCheck.Route>?> Catalog(string service, int port)
        {
            var url = config[$"PermissionCatalog:{service}"] ??
                (environment.IsDevelopment() ? $"http://localhost:{port}/swagger/v1/swagger.json" : null);
            if (string.IsNullOrWhiteSpace(url)) return null;
            try
            {
                var json = await client.GetStringAsync(url, ct);
                return PermissionCheck.Parse(json, service);
            }
            catch (Exception e) when (!ct.IsCancellationRequested && e is HttpRequestException
                or OperationCanceledException or System.Text.Json.JsonException or InvalidOperationException or UriFormatException)
            {
                return null;
            }
        }
        var business = Catalog("Bzss", 6603);
        var files = Catalog("File", 6604);
        var finance = Catalog("Fmis", 6605);
        await Task.WhenAll(business, files, finance);
        return await PermissionCheck.Load(repository, local, await business, await files, ct, await finance);
    }
}
