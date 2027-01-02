using System.Data.Common;
using LinkWin.Core.Localization;

namespace LinkWin.Repository.Localization;

public sealed class LanguageVersionSource(Func<DbConnection> connect) : ILanguageVersionSource
{
    public async Task<LanguageVersions> ReadAsync(LanguageVersions? previous, CancellationToken ct)
    {
        await using var db = connect();
        await db.OpenAsync(ct);
        // 通常只返回四表的版本和行数。版本变化时才读取模块/名称的摘要，不传输任何文案。
        using var cmd = LanguageStore.Command(db, null, """
            DECLARE @options varchar(64), @revision varchar(300);
            SELECT @options=CONCAT(MAX(CONVERT(bigint,CacheVersion)),':',COUNT_BIG(*))
              FROM dbo.tb_Basc_Language;
            SELECT @revision=CONCAT(@options,'/',
                (SELECT CONCAT(MAX(CONVERT(bigint,CacheVersion)),':',COUNT_BIG(*)) FROM dbo.tb_Basc_LangArea),'/',
                (SELECT CONCAT(MAX(CONVERT(bigint,CacheVersion)),':',COUNT_BIG(*)) FROM dbo.tb_Basc_LangItem),'/',
                (SELECT CONCAT(MAX(CONVERT(bigint,CacheVersion)),':',COUNT_BIG(*)) FROM dbo.tb_Basc_LangText));
            SELECT @revision,@options;
            IF @revision=@previous RETURN;
            SELECT a.AreaType,CASE WHEN a.AreaType=3 THEN t.Id ELSE a.Id END,
                a.AppsId,a.AreaCode,CONCAT(MAX(CONVERT(bigint,a.CacheVersion)),':',
                MAX(CONVERT(bigint,t.CacheVersion)),':',COUNT_BIG(DISTINCT t.Id),':',
                MAX(CONVERT(bigint,i.CacheVersion)),':',COUNT_BIG(i.Id))
            FROM dbo.tb_Basc_LangArea a
            JOIN dbo.tb_Basc_LangItem t ON t.AreaId=a.Id AND t.IsDeleted=0
            LEFT JOIN dbo.tb_Basc_LangText i ON i.LangItemId=t.Id AND i.IsDeleted=0
            WHERE a.IsDeleted=0
            GROUP BY a.AreaType,a.Id,a.AppsId,a.AreaCode,CASE WHEN a.AreaType=3 THEN t.Id ELSE a.Id END;
            """, ("@previous", previous?.Revision ?? ""));
        await using var reader = await cmd.ExecuteReaderAsync(ct);
        await reader.ReadAsync(ct);
        var revision = reader.GetString(0);
        if (previous?.Revision == revision) return previous;
        var options = reader.GetString(1);
        if (!await reader.NextResultAsync(ct)) throw new InvalidOperationException("缺少语言缓存版本");
        var scopes = new List<LanguageScope>();
        while (await reader.ReadAsync(ct))
            scopes.Add(new((LangAreaType)Convert.ToByte(reader[0]), Convert.ToInt32(reader[1]),
                Convert.ToInt32(reader[2]), reader.GetString(3), reader.GetString(4)));
        return new(revision, options, scopes);
    }
}
