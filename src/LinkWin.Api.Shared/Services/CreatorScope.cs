using LinkWin.Core.Dtos;
using LinkWin.Repository;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;

namespace LinkWin.Api.Shared.Services;

// 每次请求独立计算，列表和详情使用同一个页面功能的资源绑定。
public sealed class CreatorScope(IConfiguration config, ICurrentUser user) : ICreatorScope
{
    private readonly Dictionary<(string, string, int), int[]?> cache = new();

    public async Task<int[]?> ResolveAsync(string app, string feature, CancellationToken ct)
    {
        var uid = user.UserId;
        if (!user.IsAuthenticated || uid <= 0) throw new BusinessException(MessageKeys.InvalidUser, ApiCodes.Forbidden);
        var key = (app, feature, uid);
        if (cache.TryGetValue(key, out var cached)) return cached;
        return cache[key] = await ResolveForUserAsync(config, uid, app, feature, ct);
    }

    public static async Task<int[]?> ResolveForUserAsync(IConfiguration config, int uid,
        string app, string feature, CancellationToken ct)
    {
        await using var db = new SqlConnection(config["Db:Base"]);
        await db.OpenAsync(ct);
        using var cmd = db.CreateCommand();
        cmd.CommandText = Query;
        cmd.Parameters.AddWithValue("@app", app);
        cmd.Parameters.AddWithValue("@feature", feature);
        cmd.Parameters.AddWithValue("@uid", uid);
        foreach (var scope in Enum.GetValues<DataScope>())
            cmd.Parameters.AddWithValue("@scope" + scope, (byte)scope);
        using var reader = await cmd.ExecuteReaderAsync(ct);
        var ids = new List<int>();
        while (await reader.ReadAsync(ct))
        {
            var id = reader.GetInt32(0);
            if (id == 0) return null;
            if (id > 0) ids.Add(id);
        }
        return ids.ToArray();
    }

    private const string Query = """
        DECLARE @today date=CONVERT(date,GETDATE());
        DECLARE @aid int=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode=@app AND IsDeleted=0);
        DECLARE @rid int=(SELECT DataInfoId FROM dbo.tb_Auth_CrudInfo
            WHERE AppsId=@aid AND CrudCode=@feature AND IsDeleted=0);
        IF @rid=0 OR EXISTS(SELECT 1 FROM dbo.tb_Auth_User WHERE Id=@uid AND IsAdmin=1 AND IsDeleted=0 AND IsActived=1)
        BEGIN
            SELECT 0;
            RETURN;
        END;

        DECLARE @rules TABLE(ScopeType tinyint, TargetId int, Children bit);
        INSERT @rules
        SELECT DISTINCT r.ScopeType,i.TargetDataId,i.IncludeChildren
        FROM dbo.tb_Auth_DataInfo d
        JOIN dbo.tb_Auth_DataRoleRule r ON r.DataInfoId=d.Id AND r.IsActived=1 AND r.IsDeleted=0
        JOIN dbo.tb_Auth_DataRole a ON a.Id=r.DataRoleId AND a.AppsId=d.AppsId AND a.IsActived=1 AND a.IsDeleted=0
        JOIN dbo.tb_Auth_DataRoleUser u ON u.DataRoleId=a.Id AND u.AuthUserId=@uid AND u.IsDeleted=0
        LEFT JOIN dbo.tb_Auth_DataRoleRuleItem i ON i.DataRoleRuleId=r.Id AND i.IsDeleted=0 AND i.IsActived=1 AND i.TargetDataId>0
        WHERE d.Id=@rid AND d.AppsId=@aid AND d.DataType=2 AND d.IsDeleted=0
            AND (u.BegDate IS NULL OR u.BegDate<=@today) AND (u.EndDate IS NULL OR u.EndDate>=@today);
        IF EXISTS(SELECT 1 FROM @rules WHERE ScopeType=@scopeAll)
        BEGIN
            SELECT 0;
            RETURN;
        END;

        ;WITH Staff AS (
            SELECT Id, AuthUserId, CompanyId FROM dbo.tb_Auth_Employee
            WHERE IsDeleted=0 AND EmpStatus=1 AND AuthUserId>0
                AND (EntryDate IS NULL OR EntryDate<=@today) AND (LeaveDate IS NULL OR LeaveDate>=@today)
        ), Assignments AS (
            SELECT e.AuthUserId, x.DeptId FROM Staff e JOIN dbo.tb_Auth_DeptEmpl x ON x.EmpId=e.Id
            WHERE x.IsDeleted=0 AND x.IsActived=1
                AND (x.BegDate IS NULL OR x.BegDate<=@today) AND (x.EndDate IS NULL OR x.EndDate>=@today)
        ), Roots AS (
            SELECT DeptId, CASE WHEN r.ScopeType=@scopeDepartmentTree THEN 1 ELSE 0 END AS ExpandTree
            FROM Assignments CROSS JOIN @rules r
            WHERE AuthUserId=@uid AND r.ScopeType IN (@scopeDepartment,@scopeDepartmentTree)
            UNION
            SELECT TargetId, CONVERT(int,Children) FROM @rules WHERE ScopeType=@scopeDepartments
        ), Tree AS (
            SELECT d.Id, r.ExpandTree, CAST(CONCAT('/',d.Id,'/') AS varchar(max)) AS Visited
            FROM Roots r JOIN dbo.tb_Auth_Department d ON d.Id=r.DeptId AND d.IsDeleted=0 AND d.IsActived=1
            UNION ALL
            SELECT d.Id,t.ExpandTree,CAST(CONCAT(t.Visited,d.Id,'/') AS varchar(max))
            FROM Tree t JOIN dbo.tb_Auth_Department d ON d.ParentId=t.Id
            WHERE t.ExpandTree=1 AND d.IsActived=1 AND d.IsDeleted=0
                AND CHARINDEX(CONCAT('/',d.Id,'/'),t.Visited)=0
        ), Companies AS (
            SELECT CompanyId FROM Staff WHERE AuthUserId=@uid AND EXISTS(SELECT 1 FROM @rules WHERE ScopeType=@scopeCompany)
            UNION
            SELECT TargetId FROM @rules WHERE ScopeType=@scopeCompanies
        )
        SELECT @uid WHERE EXISTS(SELECT 1 FROM @rules WHERE ScopeType=@scopeSelf)
        UNION
        SELECT x.AuthUserId FROM Assignments x JOIN Tree t ON t.Id=x.DeptId
        UNION
        SELECT e.AuthUserId FROM Staff e JOIN Companies c ON e.CompanyId=c.CompanyId
            JOIN dbo.tb_Basc_Company b ON b.Id=c.CompanyId AND b.IsDeleted=0 AND b.Id>0
        UNION
        SELECT e.AuthUserId FROM Staff e JOIN @rules r ON r.ScopeType=@scopeEmployees AND r.TargetId=e.Id
        OPTION(MAXRECURSION 32767);
        """;
}
