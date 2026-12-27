using LinkWin.Core;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Repo.Base.Auth;

namespace LinkWin.Api.Base.Infrastructure;

public sealed class FunctionPermissions
{
    private readonly Dictionary<int, (int Parent, bool Granted)> functions = new();
    private readonly List<(int Id, string Method, string Path, string Action)> items = new();

    public static async Task<FunctionPermissions> Load(IPermissionRepository repository, int app, int uid, CancellationToken ct)
    {
        var result = new FunctionPermissions();
        foreach (var row in await repository.ReadFunctionsAsync(app, uid, ct))
        {
            result.functions[row.Id] = (row.Parent, row.Granted);
            if (row is { Method: not null, Path: not null, Action: not null })
                result.items.Add((row.Id, row.Method.ToUpperInvariant(),
                    FunctionRoute.Normalize(row.Path), row.Action.Trim().ToLowerInvariant()));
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
        "company.view" => Allows("GET", Controllers.Basc.CompanyController.ListRoute),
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
