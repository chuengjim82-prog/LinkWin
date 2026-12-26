using LinkWin.Core;
using LinkWin.Dtos.Base.Auth;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;

namespace LinkWin.Api.Base.Infrastructure;

public sealed class FunctionPermissions
{
    private readonly Dictionary<int, (int Parent, bool Granted)> functions = new();
    private readonly List<(int Id, string Method, string Path, string Action)> items = new();

    public static async Task<FunctionPermissions> Load(IConfiguration config, int app, int uid, CancellationToken ct)
    {
        var result = new FunctionPermissions();
        await using var db = new SqlConnection(config["Db:Base"]);
        await db.OpenAsync(ct);
        using var cmd = db.CreateCommand();
        cmd.CommandText = """
            DECLARE @day date=CONVERT(date,GETDATE());
            SELECT f.Id, f.ParentId, CASE WHEN EXISTS (
                SELECT 1 FROM dbo.tb_Auth_CrudRoleCrud c
                JOIN dbo.tb_Auth_CrudRole r ON r.Id=c.CrudRoleId AND r.AppsId=f.AppsId AND r.IsDeleted=0 AND r.IsActived=1
                JOIN dbo.tb_Auth_CrudRoleUser u ON u.CrudRoleId=r.Id AND u.AuthUserId=@uid AND u.IsDeleted=0
                WHERE c.CrudInfoId=f.Id AND c.IsDeleted=0
                  AND (u.BegDate IS NULL OR u.BegDate<=@day) AND (u.EndDate IS NULL OR u.EndDate>=@day)
            ) THEN 1 ELSE 0 END, i.Method, i.ApiPath, i.[Action]
            FROM dbo.tb_Auth_CrudInfo f LEFT JOIN dbo.tb_Auth_CrudItem i ON i.CrudInfoId=f.Id AND i.IsDeleted=0
            WHERE f.AppsId=@app AND f.IsDeleted=0
            """;
        cmd.Parameters.AddWithValue("@app", app);
        cmd.Parameters.AddWithValue("@uid", uid);
        using var reader = await cmd.ExecuteReaderAsync(ct);
        while (await reader.ReadAsync(ct))
        {
            var id = reader.GetInt32(0);
            result.functions[id] = (reader.GetInt32(1), reader.GetInt32(2) == 1);
            if (!reader.IsDBNull(3))
                result.items.Add((id, reader.GetString(3).ToUpperInvariant(),
                    FunctionRoute.Normalize(reader.GetString(4)), reader.GetString(5).Trim().ToLowerInvariant()));
        }
        return result;
    }

    public bool Allows(string method, string route)
    {
        var path = FunctionRoute.Normalize(route);
        var matches = items.Where(x => x.Path == path && x.Method == method.ToUpperInvariant()).ToArray();
        if (matches.Length == 0 && method == "HEAD") return Allows("GET", path);
        // 无映射的接口继续沿用原有认证和策略。多重映射不放宽权限。
        return matches.All(x => functions[x.Id].Granted);
    }

    // 管理策略只能通过显式授权，不接受未登记路由的默认放行。
    public bool ExplicitlyAllows(string method, string route)
    {
        var path = FunctionRoute.Normalize(route);
        var verb = method.ToUpperInvariant();
        if (verb == "HEAD" && !items.Any(x => x.Path == path && x.Method == verb)) verb = "GET";
        return items.Any(x => x.Path == path && x.Method == verb) && Allows(verb, path);
    }

    public bool Granted(int id) => functions.GetValueOrDefault(id).Granted;

    internal bool AllowsList(string code) => code switch
    {
        "company.view" => Allows("GET", Controllers.Basc.CompaniesController.ListRoute),
        "customer.view" => Allows("GET", "api/base/customer"),
        "supplier.view" => Allows("GET", "api/base/supplier"),
        _ => false
    };

    public IEnumerable<object> Routes(int id, bool admin) =>
        items.Where(x => x.Id == id).Select(x => new
        {
            x.Method, x.Path, x.Action, Allowed = admin || Allows(x.Method, x.Path)
        });

    public void Filter(List<MenuTreeDto> menus)
    {
        foreach (var node in menus)
        {
            Filter(node.Children);
            if (node.CrudInfoId <= 0) continue;
            node.DeniedActions = items.Where(x => (x.Id == node.CrudInfoId || functions[x.Id].Parent == node.CrudInfoId)
                    && !functions[x.Id].Granted)
                .Select(x => x.Action).Distinct().ToArray();
        }
        menus.RemoveAll(n => n.IsDirectory && n.Children.Count == 0 ||
            n.CrudInfoId > 0 && !n.AllowAny && !functions.GetValueOrDefault(n.CrudInfoId).Granted);
    }
}
