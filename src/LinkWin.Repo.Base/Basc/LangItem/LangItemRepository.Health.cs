namespace LinkWin.Repo.Base.Basc;

public partial class LangItemRepository
{
    // 与 NameLtCnRows.sql 的业务表白名单同步。历史引用保留，避免误报孤立资源。
    private static readonly string[] NameSources =
    [
        "LinkWinBase.dbo.tb_Auth_AppsInfo",
        "LinkWinBase.dbo.tb_Auth_AppsMenu",
        "LinkWinBase.dbo.tb_Auth_BaseRole",
        "LinkWinBase.dbo.tb_Auth_CrudField",
        "LinkWinBase.dbo.tb_Auth_CrudInfo",
        "LinkWinBase.dbo.tb_Auth_CrudRole",
        "LinkWinBase.dbo.tb_Auth_DataInfo",
        "LinkWinBase.dbo.tb_Auth_DataRole",
        "LinkWinBase.dbo.tb_Auth_Department",
        "LinkWinBase.dbo.tb_Basc_City",
        "LinkWinBase.dbo.tb_Basc_Country",
        "LinkWinBase.dbo.tb_Basc_Currency",
        "LinkWinBase.dbo.tb_Basc_OptionItem",
        "LinkWinBase.dbo.tb_Basc_OptionKind",
        "LinkWinBzss.dbo.tb_Base_CustPort",
        "LinkWinBzss.dbo.tb_Base_Serv1Kind",
        "LinkWinBzss.dbo.tb_Base_Serv2Type",
        "LinkWinBzss.dbo.tb_Base_Serv3Name",
        "LinkWinBzss.dbo.tb_Base_Serv4Item",
        "LinkWinBzss.dbo.tb_Base_Serv5Attn",
        "LinkWinBzss.dbo.tb_Base_Serv6Status",
        "LinkWinBzss.dbo.tb_Base_Supplier",
        "LinkWinBzss.dbo.tb_Finis_FeeItem",
        "LinkWinBzss.dbo.tb_Finis_FeeUnit",
        "LinkWinDocs.dbo.tb_OcrAi_AiModel",
        "LinkWinDocs.dbo.tb_OcrAi_AiProvider",
        "LinkWinDocs.dbo.tb_OcrAi_Profile",
        "LinkWinBzss.dbo.tb_Base_PodPort",
        "LinkWinBzss.dbo.tb_Base_DlvRoute",
        "LinkWinBzss.dbo.tb_Base_CityStation",
    ];

    public Task<List<LanguageIssueRow>> CheckAsync(CancellationToken ct)
    {
        var sources = string.Join("\n    UNION ALL\n    ", NameSources.Select(table =>
        {
            var active = table.StartsWith("LinkWinDocs.", StringComparison.Ordinal) ? "1" : "1-CONVERT(int,IsDeleted)";
            return $"SELECT '{table}' SourceTable,Id SourceId,NameLtId,NameLtCn COLLATE DATABASE_DEFAULT NameLtCn,{active} Active FROM {table}";
        }));
        return Fsql.Ado.QueryAsync<LanguageIssueRow>(CheckSql(sources), new { }, ct);
    }

    internal static string CheckSql(string sources) => $"""
        WITH Items AS (
            SELECT i.Id,i.AreaId,i.TextCode,i.DefaultVal,i.IsDeleted,a.AppsId,a.AreaCode,a.AreaType,
                a.IsDeleted AreaDeleted,COUNT(*) OVER(PARTITION BY i.AreaId,i.TextCode,i.IsDeleted) CodeCount
            FROM dbo.tb_Basc_LangItem i LEFT JOIN dbo.tb_Basc_LangArea a ON a.Id=i.AreaId
        ), Memory AS (
            SELECT CONVERT(varbinary(500),i.DefaultVal) SourceBytes,t.LanguageId,
                MIN(TRIM(t.LangTextVal)) Suggestion
            FROM Items i JOIN dbo.tb_Basc_LangText t ON t.LangItemId=i.Id
            WHERE i.IsDeleted=0 AND i.AreaDeleted=0 AND t.IsDeleted=0 AND i.AreaType IN (1,2,3)
                AND NULLIF(TRIM(NCHAR(9)+NCHAR(10)+NCHAR(13)+N'　 ' FROM t.LangTextVal),N'') IS NOT NULL
            GROUP BY CONVERT(varbinary(500),i.DefaultVal),t.LanguageId
            HAVING COUNT(DISTINCT CONVERT(varbinary(500),TRIM(t.LangTextVal)))=1
        ), BusinessNames AS (
            {sources}
        ), Issues AS (
            SELECT issue.Kind,i.AppsId,i.AreaCode,COALESCE(i.Id,b.NameLtId) ItemId,i.TextCode,
                i.DefaultVal Original,CAST(NULL AS varchar(50)) LangCode,b.NameLtCn Actual,b.SourceTable,b.SourceId,
                CAST(NULL AS nvarchar(250)) Suggestion
            FROM BusinessNames b FULL JOIN Items i ON i.Id=b.NameLtId
            CROSS APPLY (VALUES
                ('Invalid',CASE WHEN b.SourceId IS NOT NULL AND (i.Id IS NULL OR b.Active=1 AND i.IsDeleted=1) THEN 1 END),
                ('Mismatch',CASE WHEN b.SourceId IS NOT NULL AND i.Id IS NOT NULL AND
                    (b.NameLtCn IS NULL OR DATALENGTH(b.NameLtCn)<>DATALENGTH(i.DefaultVal)
                     OR CONVERT(varbinary(max),b.NameLtCn)<>CONVERT(varbinary(max),i.DefaultVal)) THEN 1 END),
                ('Module',CASE WHEN i.Id IS NOT NULL AND b.SourceId IS NOT NULL AND
                    (i.AreaType IN (1,2) OR i.IsDeleted=1 AND (i.AreaType IS NULL OR i.AreaType<>3)) THEN 1 END),
                ('Orphan',CASE WHEN b.SourceId IS NULL AND i.IsDeleted=0 AND i.AreaDeleted=0 AND i.AreaType=3 THEN 1 END)
            ) issue(Kind,Found)
            WHERE issue.Found=1
            UNION ALL
            SELECT issue.Kind,i.AppsId,i.AreaCode,i.Id,i.TextCode,i.DefaultVal,NULL,NULL,NULL,NULL,NULL
            FROM Items i CROSS APPLY (VALUES
                ('Duplicate',CASE WHEN i.CodeCount>1 THEN 1 END),
                ('Module',CASE WHEN i.AreaType IS NULL OR i.AreaDeleted=1 OR i.AreaType NOT IN (1,2,3) THEN 1 END)
            ) issue(Kind,Found)
            WHERE i.IsDeleted=0 AND issue.Found=1
            UNION ALL
            SELECT CASE WHEN v.Val IS NULL THEN 'Missing' ELSE 'Repeated' END,
                i.AppsId,i.AreaCode,i.Id,i.TextCode,i.DefaultVal,l.LangCode,v.Val,NULL,NULL,
                CASE WHEN v.Val IS NULL AND m.Suggestion<>i.DefaultVal THEN m.Suggestion END
            FROM Items i CROSS JOIN dbo.tb_Basc_Language l
            LEFT JOIN Memory m ON m.SourceBytes=CONVERT(varbinary(500),i.DefaultVal) AND m.LanguageId=l.Id
            OUTER APPLY (
                SELECT MAX(NULLIF(TRIM(NCHAR(9)+NCHAR(10)+NCHAR(13)+N'　 ' FROM t.LangTextVal),N'')) Val
                FROM dbo.tb_Basc_LangText t
                WHERE t.LangItemId=i.Id AND t.LanguageId=l.Id AND t.IsDeleted=0
            ) v
            WHERE i.IsDeleted=0 AND i.AreaDeleted=0 AND l.IsActived=1 AND l.IsDeleted=0 AND l.LangCode<>'zh'
                AND (v.Val IS NULL OR (v.Val COLLATE Latin1_General_100_BIN2=LTRIM(RTRIM(i.DefaultVal))
                    AND i.DefaultVal COLLATE Latin1_General_100_BIN2 LIKE N'%[一-鿿]%'))
        )
        SELECT * FROM Issues ORDER BY Kind,AppsId,AreaCode,ItemId,LangCode,SourceTable,SourceId
        """;
}
