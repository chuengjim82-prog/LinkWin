using System.Data.Common;
using LinkWin.CodeGen.Schema;
using LinkWin.Core.Localization;
using LinkWin.Ent.Base.Basc;
using LinkWin.Service.Localization;

namespace LinkWin.IntegrationTests;

public class NameLtCnTests
{
    private sealed class Session : ILanguageWriteSession
    {
        public DbTransaction Transaction => throw new NotSupportedException();
        public TextChange? Saved { get; private set; }
        public Task<int> CreateAsync(TextChange input) => Task.FromResult(17);
        public Task UpdateAsync(int id, TextChange input)
        {
            Assert.Equal(17, id);
            Saved = input;
            return Task.CompletedTask;
        }
        public Task DeleteAsync(int id) => throw new NotSupportedException();
    }

    [Fact]
    public async Task BusinessInsertAndRenameUseTheSameChineseAsText()
    {
        var row = new Currency { Code = "USD" };
        var session = new Session();
        var change = new DataNameChange("美元", new() { [3] = "US Dollar" });
        await change.SaveRowAsync(session, 1, row, row.Code, 0, () =>
        {
            Assert.Equal("美元", row.NameLtCn);
            row.Id = 4;
            return Task.CompletedTask;
        });
        Assert.Equal(session.Saved!.DefaultVal, row.NameLtCn);
        await (change with { Chinese = "美金" }).SaveRowAsync(session, 1, row, row.Code, 0,
            () => throw new InvalidOperationException());
        Assert.Equal("美金", row.NameLtCn);
        Assert.Equal(session.Saved.DefaultVal, row.NameLtCn);
        Assert.False(DtoColumnRules.IncludeInWriteDto(new() { Name = "NameLtCn" }));
        Assert.False(DtoColumnRules.IncludeInWriteDto(new() { Name = "ServKindNameLtCn" }));
        Assert.True(DtoColumnRules.IncludeInWriteDto(new() { Name = "NameCn" }));
    }

    [SqlFact]
    public async Task BackfillHandlesDeletedRowsAndRepeatedChecks()
    {
        await using var db = new TestDatabase();
        await db.InitializeAsync(includeFixtures: false);
        await db.Sql("""
            CREATE TABLE dbo.tb_Basc_LangArea(Id int,AreaType tinyint,IsDeleted bit);
            CREATE TABLE dbo.tb_Basc_LangItem(Id int,AreaId int,DefaultVal nvarchar(250),IsDeleted bit);
            CREATE TABLE dbo.tb_Basc_Currency(Id int,NameLtId int,IsDeleted bit);
            INSERT dbo.tb_Basc_LangArea VALUES(1,3,0);
            INSERT dbo.tb_Basc_LangItem VALUES(5,1,N'美元',0),(7,1,N'历史名称',1);
            INSERT dbo.tb_Basc_Currency VALUES(1,5,0),(2,7,1);
            """);
        var script = File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "Sql", "NameLtCnRows.sql"));
        // 只在当前随机测试库内创建测试币种，禁止访问开发库。
        var rows = script[..script.IndexOf("INSERT @targets", StringComparison.Ordinal)] +
            "INSERT @targets VALUES(DB_NAME(),'tb_Basc_Currency');\n" +
            script[script.IndexOf("DECLARE @report", StringComparison.Ordinal)..];
        await db.Sql("ALTER TABLE dbo.tb_Basc_Currency ADD NameLtCn varchar(250) COLLATE Chinese_PRC_CI_AS NULL;");
        await db.Sql("UPDATE dbo.tb_Basc_Currency SET NameLtCn=N'美元';");
        await db.Sql("UPDATE dbo.tb_Basc_LangItem SET DefaultVal=REPLICATE(N'中',250) WHERE Id=5;");
        foreach (var mode in new[] { 1, 1, 0 })
            await db.Sql($"DECLARE @apply bit={mode};\n" + rows);
        await db.Sql("""
            IF NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_Currency WHERE Id=1 AND NameLtCn=REPLICATE(N'中',250) AND DATALENGTH(NameLtCn)=500)
                OR NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_Currency WHERE Id=2 AND NameLtCn=N'历史名称' AND IsDeleted=1)
                THROW 51555,'Name copy missing',1;
            """);
    }
}
