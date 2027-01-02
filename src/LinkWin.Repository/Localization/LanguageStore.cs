using System.Data.Common;
using System.Text.Json;
using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;

namespace LinkWin.Repository.Localization;

// 读取和版本检查都连接基础库。写入使用调用应用的连接，让业务行和译文共享本地事务。
public sealed class LanguageStore(Func<DbConnection> connectBase, ICurrentUser user, Func<DbConnection>? connectWrite = null) : ILanguageStore
{
    internal static DbCommand Command(DbConnection db, DbTransaction? tx, string sql,
        params (string Name, object? Value)[] parameters)
    {
        var cmd = db.CreateCommand();
        cmd.Transaction = tx;
        cmd.CommandText = sql;
        foreach (var (name, value) in parameters)
        {
            var p = cmd.CreateParameter();
            p.ParameterName = name;
            p.Value = value ?? DBNull.Value;
            cmd.Parameters.Add(p);
        }
        return cmd;
    }

    public async Task<IReadOnlyList<LanguageOption>> OptionsAsync(CancellationToken ct)
    {
        await using var db = connectBase();
        await db.OpenAsync(ct);
        using var cmd = Command(db, null, """
            SELECT Id,LangCode,LngNameNl,IsFromRtl,IsDefault FROM dbo.tb_Basc_Language
            WHERE IsDeleted=0 AND IsActived=1 ORDER BY SortIndex,Id
            """);
        await using var reader = await cmd.ExecuteReaderAsync(ct);
        var result = new List<LanguageOption>();
        while (await reader.ReadAsync(ct))
            result.Add(new(Convert.ToInt32(reader[0]), reader.GetString(1), reader.GetString(2), reader.GetBoolean(3), reader.GetBoolean(4)));
        return result.AsReadOnly();
    }

    public async Task<List<TranslationRow>> ReadAsync(LangAreaType type, int[]? ids, int? appsId, CancellationToken ct)
    {
        await using var db = connectBase();
        await db.OpenAsync(ct);
        if (!Enum.IsDefined(type) || (type == LangAreaType.Data ? ids == null : appsId == null))
            throw new ArgumentException("数据文本按 ID 查询，前端与后台资源按应用查询");
        var filter = type == LangAreaType.Data
            ? "t.Id IN (SELECT Id FROM OPENJSON(@ids) WITH (Id int '$'))"
            : ids == null ? "a.AppsId IN (0,@app)"
            : "a.AppsId IN (0,@app) AND a.Id IN (SELECT Id FROM OPENJSON(@ids) WITH (Id int '$'))";
        using var cmd = Command(db, null, $"""
            SELECT t.Id,a.AppsId,a.AreaCode,t.TextCode,t.DefaultVal,l.LangCode,i.LangTextVal,a.Id
            FROM dbo.tb_Basc_LangItem t
            JOIN dbo.tb_Basc_LangArea a ON a.Id=t.AreaId AND a.IsDeleted=0
            LEFT JOIN dbo.tb_Basc_LangText i ON i.LangItemId=t.Id AND i.IsDeleted=0
            LEFT JOIN dbo.tb_Basc_Language l ON l.Id=i.LanguageId AND l.IsDeleted=0 AND l.IsActived=1
            WHERE t.IsDeleted=0 AND a.AreaType=@type AND {filter}
            """, ("@type", (byte)type), ("@ids", JsonSerializer.Serialize(ids)), ("@app", appsId));
        await using var r = await cmd.ExecuteReaderAsync(ct);
        var rows = new List<TranslationRow>();
        while (await r.ReadAsync(ct))
            rows.Add(new(Convert.ToInt32(r[0]), Convert.ToInt32(r[1]), r.GetString(2), r.GetString(3), r.GetString(4),
                r.IsDBNull(5) ? null : r.GetString(5), r.IsDBNull(6) ? null : r.GetString(6), Convert.ToInt32(r[7])));
        return rows;
    }

    public async Task<List<int>> SearchAsync(int areaId, string keyword, CancellationToken ct)
    {
        await using var db = connectBase();
        await db.OpenAsync(ct);
        using var cmd = Command(db, null, """
            SELECT t.Id FROM dbo.tb_Basc_LangItem t
            JOIN dbo.tb_Basc_LangArea a ON a.Id=t.AreaId AND a.IsDeleted=0 AND a.AreaType=@type
            WHERE t.AreaId=@area AND t.IsDeleted=0 AND (CHARINDEX(@kw,t.DefaultVal)>0 OR EXISTS (
                SELECT 1 FROM dbo.tb_Basc_LangText i
                JOIN dbo.tb_Basc_Language l ON l.Id=i.LanguageId AND l.IsDeleted=0 AND l.IsActived=1
                WHERE i.LangItemId=t.Id AND i.IsDeleted=0 AND CHARINDEX(@kw,i.LangTextVal)>0))
            ORDER BY t.SortIndex,t.Id
            """, ("@type", (byte)LangAreaType.Data), ("@area", areaId), ("@kw", keyword));
        await using var reader = await cmd.ExecuteReaderAsync(ct);
        var result = new List<int>();
        while (await reader.ReadAsync(ct)) result.Add(Convert.ToInt32(reader[0]));
        return result;
    }

    public static async Task LockAsync(DbTransaction tx, CancellationToken ct, bool useCurrentDatabase = false)
    {
        // sp_getapplock 的锁按数据库隔离，跨库时必须显式指定 Base。
        var prefix = useCurrentDatabase ? "" : "[LinkWinBase].";
        using var cmd = Command(tx.Connection!, tx, $"""
            DECLARE @result int;
            EXEC @result={prefix}sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',
                @LockMode='Exclusive', @LockOwner='Transaction', @LockTimeout=10000;
            SELECT @result;
            """);
        if (Convert.ToInt32(await cmd.ExecuteScalarAsync(ct)) < 0)
            throw new BusinessException("语言配置正在更新，请稍后重试");
    }

    public async Task<T> WriteAsync<T>(Func<ILanguageWriteSession, Task<T>> work, CancellationToken ct, bool business = false)
    {
        await using var db = (connectWrite ?? connectBase)();
        await db.OpenAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        await LockAsync(tx, ct);
        var session = new LanguageWriteSession(tx, user, ct, business);
        var result = await work(session);
        await tx.CommitAsync(ct);
        session.FlushAudit();
        return result;
    }
}
