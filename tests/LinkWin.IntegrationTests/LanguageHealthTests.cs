using LinkWin.Repo.Base.Basc;

namespace LinkWin.IntegrationTests;

[Collection(nameof(TestDatabase))]
public class LanguageHealthTests(TestDatabase db)
{
    [SqlFact]
    public async Task ChecksSevenKindsWithoutTreatingHistoricalReferencesOrCodesAsErrors()
    {
        // 只用隔离库内的合成行，禁止测试访问三个真实业务库。
        var sql = LangItemRepository.CheckSql("""
            SELECT * FROM (VALUES ('T',1,1,N'中国 ',1),('T',2,8,N'无效',1),('T',3,3,N'USD',0),
                ('T',4,4,N'历史',0),('T',5,5,N'标题',1)) b(SourceTable,SourceId,NameLtId,NameLtCn,Active)
            """).Replace("dbo.tb_Basc_LangItem", "(VALUES (1,1,'A',N'中国',0),(2,1,'A',N'美国',0),(3,1,'B',N'USD',0),(4,1,'C',N'历史',1),(5,2,'D',N'标题',0),(6,6,'E',N'无模块',0),(7,2,'F',N'美国',0))")
            .Replace(") i LEFT JOIN", ") i(Id,AreaId,TextCode,DefaultVal,IsDeleted) LEFT JOIN")
            .Replace("dbo.tb_Basc_LangArea a ", "(VALUES (1,0,'Data',3,0),(2,0,'Page',1,0)) a(Id,AppsId,AreaCode,AreaType,IsDeleted) ")
            .Replace("dbo.tb_Basc_Language l", "(VALUES (1,'zh',1,0),(2,'en',1,0),(3,'ar',0,0)) l(Id,LangCode,IsActived,IsDeleted)")
            .Replace("dbo.tb_Basc_LangText t", "(VALUES (1,2,N'中国',0),(2,2,N'  ',0),(2,2,N'US',1),(3,2,N'USD',0),(5,2,N'Title',0),(7,2,N'US',0)) t(LangItemId,LanguageId,LangTextVal,IsDeleted)");
        var issues = await db.Orm.Ado.QueryAsync<LanguageIssueRow>(sql);
        Assert.Equal(new[] { "Duplicate", "Duplicate", "Invalid", "Mismatch", "Missing", "Module", "Module", "Orphan", "Repeated" },
            issues.Select(x => x.Kind));
        Assert.Equal(2, issues.Single(x => x.Kind == "Orphan").ItemId);
        Assert.Equal("US", issues.Single(x => x.Kind == "Missing").Suggestion);
        Assert.Equal("en", issues.Single(x => x.Kind == "Missing").LangCode);
        Assert.DoesNotContain(issues, x => x.ItemId is 3 or 4);

        var conflicting = sql.Replace("(7,2,'F',N'美国',0)", "(7,2,'F',N'美国',0),(8,2,'G',N'美国',0)")
            .Replace("(7,2,N'US',0)", "(7,2,N'US',0),(8,2,N'USA',0)");
        var mixed = await db.Orm.Ado.QueryAsync<LanguageIssueRow>(conflicting);
        Assert.Null(mixed.Single(x => x.Kind == "Missing").Suggestion);
    }
}
