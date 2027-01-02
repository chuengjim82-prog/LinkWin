using System.Text.Json;
using LinkWin.Core;
using LinkWin.Repo.Base.Auth;

namespace LinkWin.Api.Base.Infrastructure;

internal static class PermissionCheck
{
    internal record Route(string Method, string Path)
    {
        public static Route From(string method, string path) =>
            new(method.Trim().ToUpperInvariant(), FunctionRoute.Normalize(path));
        public override string ToString() => $"{Method} {Path}";
        public bool Deferred => Path.StartsWith("/api/finscg/bj-") || Path.StartsWith("/api/finsxs/bj-")
            || Path == "/api/order/sea-order" || Path.StartsWith("/api/order/sea-order/");
    }

    internal record Finding(string App, string Kind, string Target);
    internal record Mapping(Route Route, string Owner);

    internal static HashSet<Route>? Parse(string json, string service)
    {
        using var doc = JsonDocument.Parse(json);
        var root = doc.RootElement;
        if (!root.TryGetProperty("info", out var info) || !info.TryGetProperty("title", out var title)
            || title.GetString() != "LinkWin.Api." + service || !root.TryGetProperty("paths", out var paths)) return null;
        var routes = new HashSet<Route>();
        foreach (var path in paths.EnumerateObject())
        foreach (var op in path.Value.EnumerateObject())
            if (op.Name is "get" or "post" or "put" or "patch" or "delete" or "head" or "options")
                routes.Add(Route.From(op.Name, path.Name));
        return routes.Count == 0 ? null : routes;
    }

    internal static IEnumerable<Finding> Compare(string app, IEnumerable<Mapping> items,
        HashSet<Route> local, HashSet<Route>? business, HashSet<Route>? files)
    {
        var map = items.ToLookup(i => i.Route);
        foreach (var group in map.Where(g => g.Count() > 1))
            yield return new(app, "duplicate", group.Key + " · " + string.Join("、", group.Select(x => x.Owner)));
        if (app is not ("BASE" or "BZSS" or "FMIS"))
        {
            yield return new(app, "unavailable", app);
            yield break;
        }
        var known = new HashSet<Route>(local.Where(r => app == "BASE" || r.Path.StartsWith("/api/base/")
            || r.Path is "/api/basc/option-kind" or "/api/basc/option-kind/{id}" or "/api/basc/option-item" or "/api/basc/option-item/{id}"
            || r.Path == "/api/basc/company" || r.Path.StartsWith("/api/basc/company/")
            || r.Path == "/api/basc/country" || r.Path.StartsWith("/api/basc/country/")
            || r.Path == "/api/basc/city" || r.Path.StartsWith("/api/basc/city/")
            || r.Path == "/api/basc/currency" || r.Path.StartsWith("/api/basc/currency/")));
        if (app == "FMIS") known.Clear();
        if (app == "BASE")
        {
            if (files == null) yield return new(app, "unavailable", "File");
            else known.UnionWith(files);
        }
        else
        {
            if (business == null) yield return new(app, "unavailable", app == "FMIS" ? "Fmis" : "Bzss");
            else known.UnionWith(business);
        }
        foreach (var route in known)
            // 登录用户自助头像与按登录应用解析的选项读取无需分配管理权限。
            if (!(app == "BASE" && route is { Method: "GET", Path: "/api/basc/option/{id}" }) &&
                route is not ({ Method: "PUT", Path: "/api/auth/avatar" } or
                    { Method: "GET", Path: "/api/auth/time-zones" } or { Method: "PUT", Path: "/api/auth/time-zone" } or
                    { Method: "POST", Path: "/api/file/avatar" } or { Method: "GET", Path: "/api/file/avatar/{id}" }) &&
                !route.Deferred && !map.Contains(route) &&
                !(route.Method == "HEAD" && map.Contains(route with { Method = "GET" })))
                yield return new(app, "missing", route.ToString());
        foreach (var group in map)
        {
            var route = group.Key;
            if (known.Contains(route) || route.Deferred ||
                (route.Path.StartsWith("/api/file/") && (files == null || app != "BASE")) ||
                (app != "BASE" && business == null)) continue;
            yield return new(app, "stale", route + " · " + string.Join("、", group.Select(x => x.Owner)));
        }
    }

    public static async Task<object> Load(IPermissionRepository repository, HashSet<Route> local,
        HashSet<Route>? business, HashSet<Route>? files, CancellationToken ct, HashSet<Route>? finance = null)
    {
        var catalog = await repository.ReadCatalogAsync(ct);
        var apps = catalog.Apps.ToDictionary(pair => pair.Key,
            pair => pair.Value.Length == 0 ? $"App #{pair.Key}" : pair.Value);
        var issues = new List<Finding>();
        var items = new List<(int App, Mapping Item)>();
        foreach (var row in catalog.Routes)
        {
            var route = Route.From(row.Method, row.Path);
            if (row.AppId is not int appId || !apps.ContainsKey(appId))
                issues.Add(new("—", "orphan", route + " ·" + row.Owner));
            else items.Add((appId, new(route, row.Owner)));
        }
        foreach (var row in catalog.Issues)
        {
            var app = row.AppId is int appId ? apps.GetValueOrDefault(appId, "—") : "—";
            issues.Add(new(app, row.Kind, row.Target));
        }
        var byApp = items.ToLookup(i => i.App, i => i.Item);
        foreach (var (id, code) in apps)
            issues.AddRange(Compare(code, byApp[id], local, code == "FMIS" ? finance : business, files));
        return new { Apps = apps.Values, Issues = issues.OrderBy(i => i.App).ThenBy(i => i.Target) };
    }
}
