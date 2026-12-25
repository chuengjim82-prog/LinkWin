using LinkWin.Core.Dtos;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;

namespace LinkWin.Api.Base.Infrastructure;

public static class CompanyPermissions
{
    // 公司记录以自身 Id 为范围键，不将部门或个人权限扩大为整家公司。
    public static async Task<int[]?> Load(IConfiguration config, int app, int uid, CancellationToken ct)
    {
        await using var db = new SqlConnection(config["Db:Base"]);
        await db.OpenAsync(ct);
        using var cmd = db.CreateCommand();
        cmd.CommandText = """
            DECLARE @today date=CONVERT(date,GETDATE());
            DECLARE @resource int=(SELECT DataInfoId FROM dbo.tb_Auth_CrudInfo
                WHERE AppsId=@app AND CrudCode='company.view' AND IsDeleted=0);
            IF ISNULL(@resource,0)=0
            BEGIN
                SELECT 0;
                RETURN;
            END;
            SELECT DISTINCT CASE r.ScopeType WHEN @all THEN 0 WHEN @own THEN e.CompanyId
                WHEN @specified THEN i.TargetDataId END
            FROM dbo.tb_Auth_DataInfo d
            JOIN dbo.tb_Auth_DataRoleRule r ON r.DataInfoId=d.Id AND r.IsActived=1 AND r.IsDeleted=0
            JOIN dbo.tb_Auth_DataRole a ON a.Id=r.DataRoleId AND a.AppsId=d.AppsId AND a.IsActived=1 AND a.IsDeleted=0
            JOIN dbo.tb_Auth_DataRoleUser u ON u.DataRoleId=a.Id AND u.AuthUserId=@uid AND u.IsDeleted=0
            LEFT JOIN dbo.tb_Auth_DataRoleRuleItem i ON r.ScopeType=@specified AND i.DataRoleRuleId=r.Id
                AND i.IsDeleted=0 AND i.IsActived=1 AND i.TargetDataId>0
            LEFT JOIN dbo.tb_Auth_Employee e ON r.ScopeType=@own AND e.AuthUserId=u.AuthUserId
                AND e.IsDeleted=0 AND e.EmpStatus=1 AND e.CompanyId>0
                AND (e.EntryDate IS NULL OR e.EntryDate<=@today) AND (e.LeaveDate IS NULL OR e.LeaveDate>=@today)
            WHERE d.Id=@resource AND d.AppsId=@app AND d.DataType=2 AND d.IsDeleted=0
                AND (u.BegDate IS NULL OR u.BegDate<=@today) AND (u.EndDate IS NULL OR u.EndDate>=@today);
            """;
        cmd.Parameters.AddWithValue("@app", app);
        cmd.Parameters.AddWithValue("@uid", uid);
        cmd.Parameters.AddWithValue("@own", (byte)DataScope.Company);
        cmd.Parameters.AddWithValue("@specified", (byte)DataScope.Companies);
        cmd.Parameters.AddWithValue("@all", (byte)DataScope.All);
        using var reader = await cmd.ExecuteReaderAsync(ct);
        var ids = new List<int>();
        while (await reader.ReadAsync(ct))
        {
            if (reader.IsDBNull(0)) continue;
            var id = reader.GetInt32(0);
            if (id == 0) return null;
            ids.Add(id);
        }
        return ids.ToArray();
    }
}
