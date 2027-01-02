using System.Data.Common;
using System.Text.RegularExpressions;
using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;

namespace LinkWin.Repository.Localization;

/// <summary>业务名称的多语言搜索和写入前的模块归属校验。</summary>
public sealed class DataNameStore
{
    // 公共选项使用 Base 当前连接。业务库通过同一事务跨库访问语言表。
    public static DataNameStore Public { get; } = new("dbo", null);
    public static DataNameStore Bzss { get; } = new("LinkWinBase.dbo", "BZSS");
    public static DataNameStore Fmis { get; } = new("LinkWinBase.dbo", "FMIS");

    private readonly string _schema;
    private readonly string? _appCode;

    private DataNameStore(string schema, string? appCode)
    {
        _schema = schema;
        _appCode = appCode;
    }

    // 仅允许单列名，调用方用 nameof 指定视图列，关键字始终绑定为 @kw。
    public string Matches(string column = "NameLtId")
    {
        if (!Regex.IsMatch(column, @"\A[A-Za-z_][A-Za-z0-9_]{0,127}\z"))
            throw new ArgumentException("无效的名称关联字段", nameof(column));
        return $"""
            [{column}] IN (
                SELECT t.Id FROM {_schema}.tb_Basc_LangItem t
                JOIN {_schema}.tb_Basc_LangArea a ON a.Id=t.AreaId AND a.IsDeleted=0 AND a.AreaType={(byte)LangAreaType.Data}
                WHERE t.IsDeleted=0 AND (CHARINDEX(@kw,t.DefaultVal)>0 OR EXISTS (
                    SELECT 1 FROM {_schema}.tb_Basc_LangText i
                    JOIN {_schema}.tb_Basc_Language l ON l.Id=i.LanguageId AND l.IsDeleted=0 AND l.IsActived=1
                    WHERE i.LangItemId=t.Id AND i.IsDeleted=0 AND CHARINDEX(@kw,i.LangTextVal)>0)))
            """;
    }

    public async Task<int> RequireAreaAsync(DbTransaction tx, string areaCode, int? nameLtId)
    {
        var owner = _appCode == null ? "0"
            : $"(SELECT Id FROM {_schema}.tb_Auth_AppsInfo WHERE AppsCode=@app AND IsDeleted=0)";
        using var cmd = LanguageStore.Command(tx.Connection!, tx, $"""
            SELECT a.Id, CASE WHEN @name IS NULL OR EXISTS (
                SELECT 1 FROM {_schema}.tb_Basc_LangItem t
                WHERE t.Id=@name AND t.AreaId=a.Id AND t.IsDeleted=0
            ) THEN 1 ELSE 0 END
            FROM {_schema}.tb_Basc_LangArea a
            WHERE a.AppsId={owner} AND a.AreaCode=@code AND a.IsDeleted=0 AND a.AreaType=@type
            """, ("@code", areaCode), ("@type", (byte)LangAreaType.Data), ("@name", nameLtId));
        cmd.Parameters["@name"].DbType = System.Data.DbType.Int32;
        if (_appCode != null)
        {
            var app = cmd.CreateParameter();
            app.ParameterName = "@app";
            app.Value = _appCode;
            cmd.Parameters.Add(app);
        }
        var scope = _appCode == null ? "公共" : "业务";
        await using var reader = await cmd.ExecuteReaderAsync();
        if (!await reader.ReadAsync() || reader.GetInt32(1) == 0)
            throw new BusinessException($"请检查{scope}数据模块 {areaCode} 和名称关联");
        var area = reader.GetInt32(0);
        if (await reader.ReadAsync()) throw new BusinessException($"语言模块 {areaCode} 重复");
        return area;
    }
}
