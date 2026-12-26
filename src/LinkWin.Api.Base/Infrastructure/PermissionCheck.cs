using System.Text.Json;
using LinkWin.Core;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;

namespace LinkWin.Api.Base.Infrastructure;

internal static class PermissionCheck
{
    internal record Route(string Method, string Path)
    {
        public static Route From(string method, string path) =>
            new(method.Trim().ToUpperInvariant(), FunctionRoute.Normalize(path));
        public override string ToString() => $"{Method} {Path}";
        public bool Deferred => Path.StartsWith("/api/finscg/bj-") || Path.StartsWith("/api/finsxs/bj-")
            || Path == "/api/sea-orders" || Path.StartsWith("/api/sea-orders/");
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
        if (app is not ("BASE" or "BZSS"))
        {
            yield return new(app, "unavailable", app);
            yield break;
        }
        var known = new HashSet<Route>(local.Where(r => app == "BASE" || r.Path.StartsWith("/api/base/")
            || r.Path == "/api/basc/companies" || r.Path.StartsWith("/api/basc/companies/")
            || r.Path == "/api/basc/countries" || r.Path.StartsWith("/api/basc/countries/")
            || r.Path == "/api/basc/cities" || r.Path.StartsWith("/api/basc/cities/")
            || r.Path == "/api/basc/currencies" || r.Path.StartsWith("/api/basc/currencies/")));
        if (app == "BASE")
        {
            if (files == null) yield return new(app, "unavailable", "File");
            else known.UnionWith(files);
        }
        else
        {
            if (business == null) yield return new(app, "unavailable", "Bzss");
            else known.UnionWith(business);
        }
        foreach (var route in known)
            // 登录用户自助头像与按登录应用解析的选项读取无需分配管理权限。
            if (!(app == "BASE" && route is { Method: "GET", Path: "/api/basc/options/{id}" }) &&
                route is not ({ Method: "PUT", Path: "/api/auth/avatar" } or
                    { Method: "POST", Path: "/api/file/avatar" } or { Method: "GET", Path: "/api/file/avatar/{id}" }) &&
                !route.Deferred && !map.Contains(route) &&
                !(route.Method == "HEAD" && map.Contains(route with { Method = "GET" })))
                yield return new(app, "missing", route.ToString());
        foreach (var group in map)
        {
            var route = group.Key;
            if (known.Contains(route) || route.Deferred ||
                (route.Path.StartsWith("/api/file/") && (files == null || app != "BASE")) ||
                (app == "BZSS" && business == null)) continue;
            yield return new(app, "stale", route + " · " + string.Join("、", group.Select(x => x.Owner)));
        }
    }

    public static async Task<object> Load(IConfiguration config, HashSet<Route> local,
        HashSet<Route>? business, HashSet<Route>? files, CancellationToken ct)
    {
        var apps = new Dictionary<int, string>();
        var issues = new List<Finding>();
        var items = new List<(int App, Mapping Item)>();
        await using var db = new SqlConnection(config["Db:Base"]);
        await db.OpenAsync(ct);
        using var cmd = db.CreateCommand();
        cmd.CommandText = """
            SELECT Id,AppsCode FROM dbo.tb_Auth_AppsInfo WHERE IsDeleted=0 ORDER BY SortIndex,Id;
            SELECT f.AppsId,i.Method,i.ApiPath,CONCAT(f.CrudCode,' #',i.Id)
            FROM dbo.tb_Auth_CrudItem i LEFT JOIN dbo.tb_Auth_CrudInfo f ON f.Id=i.CrudInfoId AND f.IsDeleted=0
            WHERE i.IsDeleted=0;
            SELECT m.AppsId,CASE WHEN ISNULL(m.CrudInfoId,0)>0 THEN 'brokenMenu' ELSE 'menu' END,
                   CONCAT(m.MenuCode,' · ',m.RoutePath)
            FROM dbo.tb_Auth_AppsMenu m
            LEFT JOIN dbo.tb_Auth_CrudInfo f ON f.Id=m.CrudInfoId AND f.AppsId=m.AppsId AND f.IsDeleted=0
            WHERE m.IsDeleted=0 AND m.MenuType='menu' AND f.Id IS NULL AND
                  (ISNULL(m.CrudInfoId,0)>0 OR (m.AllowAny=0 AND m.MenuCode NOT LIKE 'dev.%' AND ISNULL(m.RoutePath,'') NOT LIKE '/dev/%'))
            UNION ALL
            SELECT f.AppsId,CASE WHEN f.DataInfoId>0 THEN 'brokenData' ELSE 'scope' END,
                CONCAT(f.CrudCode,' · DataInfoId ',ISNULL(f.DataInfoId,0))
            FROM dbo.tb_Auth_CrudInfo f JOIN dbo.tb_Auth_AppsInfo a ON a.Id=f.AppsId
            LEFT JOIN dbo.tb_Auth_DataInfo d ON d.Id=f.DataInfoId AND d.AppsId=f.AppsId AND d.DataType=2 AND d.IsDeleted=0
            WHERE f.IsDeleted=0 AND d.Id IS NULL AND (f.DataInfoId>0 OR
                (a.AppsCode IN ('BASE','BZSS') AND f.CrudCode='company.view') OR
                (a.AppsCode='BZSS' AND f.CrudCode IN ('customer.view','supplier.view')))
            UNION ALL
            SELECT r.AppsId,'emptyRole',CONCAT(r.RoleCode,' #',r.Id)
            FROM dbo.tb_Auth_CrudRole r WHERE r.IsDeleted=0 AND r.IsActived=1 AND NOT EXISTS(
                SELECT 1 FROM dbo.tb_Auth_CrudRoleCrud g JOIN dbo.tb_Auth_CrudInfo f
                  ON f.Id=g.CrudInfoId AND f.AppsId=r.AppsId AND f.IsDeleted=0
                WHERE g.CrudRoleId=r.Id AND g.IsDeleted=0)
            UNION ALL
            SELECT r.AppsId,'brokenRole',CONCAT(r.RoleCode,' · CrudInfoId ',g.CrudInfoId)
            FROM dbo.tb_Auth_CrudRoleCrud g JOIN dbo.tb_Auth_CrudRole r ON r.Id=g.CrudRoleId AND r.IsDeleted=0
            LEFT JOIN dbo.tb_Auth_CrudInfo f ON f.Id=g.CrudInfoId AND f.AppsId=r.AppsId AND f.IsDeleted=0
            WHERE g.IsDeleted=0 AND f.Id IS NULL;
            """;
        await using var reader = await cmd.ExecuteReaderAsync(ct);
        while (await reader.ReadAsync(ct))
        {
            var id = reader.GetInt32(0);
            var code = reader.IsDBNull(1) ? "" : reader.GetString(1).Trim();
            apps[id] = code.Length == 0 ? $"App #{id}" : code;
        }
        await reader.NextResultAsync(ct);
        while (await reader.ReadAsync(ct))
        {
            var route = Route.From(reader.GetString(1), reader.GetString(2));
            var owner = reader.GetString(3);
            if (reader.IsDBNull(0) || !apps.ContainsKey(reader.GetInt32(0)))
                issues.Add(new("—", "orphan", route + " ·" + owner));
            else items.Add((reader.GetInt32(0), new(route, owner)));
        }
        await reader.NextResultAsync(ct);
        while (await reader.ReadAsync(ct))
        {
            var app = reader.IsDBNull(0) ? "—" : apps.GetValueOrDefault(reader.GetInt32(0), "—");
            issues.Add(new(app, reader.GetString(1), reader.GetString(2)));
        }
        var byApp = items.ToLookup(i => i.App, i => i.Item);
        foreach (var (id, code) in apps)
            issues.AddRange(Compare(code, byApp[id], local, business, files));
        return new { Apps = apps.Values, Issues = issues.OrderBy(i => i.App).ThenBy(i => i.Target) };
    }
}
