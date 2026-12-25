using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;

namespace LinkWin.Api.Base.Infrastructure;

internal sealed class PermissionReport
{
    internal record App(int Id, string Code, int NameId, DateTime? Start, DateTime? End);
    internal record Feature(int Id, string Code, int NameId, int Resource, string? ResourceCode);
    internal record Role(bool Data, int Id, string Code, int NameId, bool Enabled, DateTime? Start, DateTime? End);
    internal record Rule(int RoleId, string Resource, byte Scope, bool Enabled, int? Target, bool Children);
    public List<App> Apps { get; } = [];
    public List<Feature> Features { get; } = [];
    public List<Role> Roles { get; } = [];
    public List<Rule> Rules { get; } = [];
    public Dictionary<int, List<int>> Sources { get; } = [];
    public DateTime Today { get; private set; }

    public static async Task<PermissionReport> Load(IConfiguration config, int uid, int app, CancellationToken ct)
    {
        var report = new PermissionReport();
        await using var db = new SqlConnection(config["Db:Base"]);
        await db.OpenAsync(ct);
        using var cmd = db.CreateCommand();
        cmd.Parameters.AddWithValue("@uid", uid);
        cmd.Parameters.AddWithValue("@app", app);
        cmd.CommandText = """
            SELECT CONVERT(date,GETDATE());
            SELECT a.Id,a.AppsCode,a.NameLtId,u.BegDate,u.EndDate
            FROM dbo.tb_Auth_AppsInfo a OUTER APPLY (
                SELECT TOP 1 BegDate,EndDate FROM dbo.tb_Auth_AppsUser
                WHERE AppsId=a.Id AND UserId=@uid AND IsDeleted=0
                ORDER BY CASE WHEN BegDate>CONVERT(date,GETDATE()) THEN 1
                    WHEN EndDate<CONVERT(date,GETDATE()) THEN 2 ELSE 0 END, Id DESC
            ) u WHERE a.IsDeleted=0 AND a.AppsCode IS NOT NULL ORDER BY a.SortIndex,a.Id;

            SELECT f.Id,f.CrudCode,f.NameLtId,f.DataInfoId,d.DataCode
            FROM dbo.tb_Auth_CrudInfo f LEFT JOIN dbo.tb_Auth_DataInfo d ON d.Id=f.DataInfoId
                AND d.AppsId=f.AppsId AND d.IsDeleted=0 AND d.DataType=2
            WHERE f.AppsId=@app AND f.IsDeleted=0 ORDER BY f.CrudCode;

            SELECT 0,r.Id,r.RoleCode,r.NameLtId,r.IsActived,u.BegDate,u.EndDate
            FROM dbo.tb_Auth_CrudRoleUser u JOIN dbo.tb_Auth_CrudRole r ON r.Id=u.CrudRoleId
            WHERE u.AuthUserId=@uid AND u.IsDeleted=0 AND r.AppsId=@app AND r.IsDeleted=0
            UNION ALL
            SELECT 1,r.Id,r.RoleCode,r.NameLtId,r.IsActived,u.BegDate,u.EndDate
            FROM dbo.tb_Auth_DataRoleUser u JOIN dbo.tb_Auth_DataRole r ON r.Id=u.DataRoleId
            WHERE u.AuthUserId=@uid AND u.IsDeleted=0 AND r.AppsId=@app AND r.IsDeleted=0;

            SELECT DISTINCT c.CrudInfoId,r.Id
            FROM dbo.tb_Auth_CrudRoleCrud c JOIN dbo.tb_Auth_CrudRole r ON r.Id=c.CrudRoleId
            JOIN dbo.tb_Auth_CrudRoleUser u ON u.CrudRoleId=r.Id
            WHERE u.AuthUserId=@uid AND u.IsDeleted=0 AND r.AppsId=@app AND r.IsDeleted=0 AND c.IsDeleted=0;

            SELECT r.DataRoleId,d.DataCode,r.ScopeType,r.IsActived,i.TargetDataId,i.IncludeChildren
            FROM dbo.tb_Auth_DataRoleRule r JOIN dbo.tb_Auth_DataInfo d ON d.Id=r.DataInfoId
                AND d.AppsId=@app AND d.IsDeleted=0 AND d.DataType=2
            LEFT JOIN dbo.tb_Auth_DataRoleRuleItem i ON i.DataRoleRuleId=r.Id AND i.IsActived=1 AND i.IsDeleted=0
            WHERE r.IsDeleted=0 AND EXISTS(SELECT 1 FROM dbo.tb_Auth_DataRoleUser u
                WHERE u.DataRoleId=r.DataRoleId AND u.AuthUserId=@uid AND u.IsDeleted=0);
            """;
        using var reader = await cmd.ExecuteReaderAsync(ct);
        DateTime? Date(int col) => reader.IsDBNull(col) ? null : reader.GetDateTime(col);
        await reader.ReadAsync(ct);
        report.Today = reader.GetDateTime(0);
        await reader.NextResultAsync(ct);
        while (await reader.ReadAsync(ct))
            report.Apps.Add(new(reader.GetInt32(0), reader.GetString(1), reader.GetInt32(2), Date(3), Date(4)));
        await reader.NextResultAsync(ct);
        while (await reader.ReadAsync(ct))
            report.Features.Add(new(reader.GetInt32(0), reader.GetString(1), reader.GetInt32(2),
                reader.GetInt32(3), reader.IsDBNull(4) ? null : reader.GetString(4)));
        await reader.NextResultAsync(ct);
        while (await reader.ReadAsync(ct))
            report.Roles.Add(new(reader.GetInt32(0)==1, reader.GetInt32(1), reader.GetString(2),
                reader.GetInt32(3), reader.GetBoolean(4), Date(5), Date(6)));
        await reader.NextResultAsync(ct);
        while (await reader.ReadAsync(ct))
        {
            int id = reader.GetInt32(0);
            if (!report.Sources.TryGetValue(id, out var roles)) report.Sources[id] = roles = [];
            roles.Add(reader.GetInt32(1));
        }
        await reader.NextResultAsync(ct);
        while (await reader.ReadAsync(ct))
            report.Rules.Add(new(reader.GetInt32(0), reader.GetString(1), reader.GetByte(2), reader.GetBoolean(3),
                reader.IsDBNull(4) ? null : reader.GetInt32(4), !reader.IsDBNull(5) && reader.GetBoolean(5)));
        return report;
    }

    public string Period(DateTime? start, DateTime? end) =>
        start > Today ? "未生效" : end < Today ? "已过期" : "生效中";

    public async Task<List<string>> Labels(IConfiguration config, int[] ids, bool companies, CancellationToken ct)
    {
        var result = new List<string>();
        if (ids.Length == 0) return result;
        await using var db = new SqlConnection(config["Db:Base"]);
        await db.OpenAsync(ct);
        foreach (var chunk in ids.Order().Chunk(500))
        {
            using var cmd = db.CreateCommand();
            var keys = chunk.Select((id, i) => cmd.Parameters.AddWithValue("@p" + i, id).ParameterName);
            cmd.CommandText = (companies
                ? "SELECT Id,COALESCE(NULLIF(CnName,''),EnName) FROM dbo.tb_Base_Company WHERE IsDeleted=0 AND Id IN ("
                : "SELECT Id,CONCAT(UserName,N' · ',NickName) FROM dbo.tb_Auth_User WHERE Id IN (")
                + string.Join(',', keys) + ") ORDER BY Id";
            using var reader = await cmd.ExecuteReaderAsync(ct);
            while (await reader.ReadAsync(ct)) result.Add($"#{reader.GetInt32(0)} {reader[1]}");
        }
        return result;
    }
}
