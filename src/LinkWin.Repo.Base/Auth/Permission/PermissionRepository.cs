using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;

namespace LinkWin.Repo.Base.Auth;

public sealed partial class PermissionRepository(IConfiguration config) : IPermissionRepository
{
    public async Task<List<FunctionRow>> ReadFunctionsAsync(int app, int uid, CancellationToken ct)
    {
        var rows = new List<FunctionRow>();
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
            var mapped = !reader.IsDBNull(3);
            rows.Add(new(reader.GetInt32(0), reader.GetInt32(1), reader.GetInt32(2) == 1,
                mapped ? reader.GetString(3) : null, mapped ? reader.GetString(4) : null,
                mapped ? reader.GetString(5) : null));
        }
        return rows;
    }

    public async Task<PermissionCatalog> ReadCatalogAsync(CancellationToken ct)
    {
        var catalog = new PermissionCatalog();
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
            catalog.Apps[reader.GetInt32(0)] = reader.IsDBNull(1) ? "" : reader.GetString(1).Trim();
        await reader.NextResultAsync(ct);
        while (await reader.ReadAsync(ct))
            catalog.Routes.Add((reader.IsDBNull(0) ? null : reader.GetInt32(0),
                reader.GetString(1), reader.GetString(2), reader.GetString(3)));
        await reader.NextResultAsync(ct);
        while (await reader.ReadAsync(ct))
            catalog.Issues.Add((reader.IsDBNull(0) ? null : reader.GetInt32(0),
                reader.GetString(1), reader.GetString(2)));
        return catalog;
    }
}
