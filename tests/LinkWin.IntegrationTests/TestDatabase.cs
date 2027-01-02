using System.Text.RegularExpressions;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Ent.File;
using LinkWin.Ent.Logs;
using LinkWin.Repository;
using LinkWin.Serv.File;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;

namespace LinkWin.IntegrationTests;

public sealed class SqlFactAttribute : FactAttribute
{
    internal static bool Enabled => Environment.GetEnvironmentVariable("LINKWIN_SQL_TESTS") == "1";

    public SqlFactAttribute()
    {
        if (!Enabled) Skip = "设置 LINKWIN_SQL_TESTS=1 后使用本机独立 SQL Server 测试库";
    }
}

[CollectionDefinition(nameof(TestDatabase))]
public sealed class SqlCollection : ICollectionFixture<TestDatabase>;

public sealed class TestUser : ICurrentUser, ICurrentOperator
{
    public int UserId => 1;
    public string UserNic => "tester";
    public IReadOnlyList<string> Permissions => [];
    public bool IsAuthenticated => true;
}

public sealed class TestDatabase : IAsyncLifetime
{
    // Never load an API configuration or accept a database name from the environment.
    private static readonly string Local =
        (Environment.GetEnvironmentVariable("LINKWIN_TEST_LOCALDB") == "1"
            ? @"Server=(localdb)\MSSQLLocalDB;"
            : "Server=.;") + "Integrated Security=true;TrustServerCertificate=true;Pooling=false;Connect Timeout=15;";
    private readonly string name = "LinkWinTests_" + Guid.NewGuid().ToString("N");
    private bool created;
    private string Connection => Local + "Database=" + name;
    public IFreeSql Orm { get; private set; } = null!;
    public TestUser User { get; } = new();
    public IConfiguration Config => new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
    {
        ["Db:Bzss"] = Connection,
        ["Db:Base"] = Connection,
        ["SeaOrders:Approvers:0"] = User.UserId.ToString()
    }).Build();

    public Task InitializeAsync() => InitializeAsync(includeFixtures: true);

    public async Task InitializeAsync(bool includeFixtures)
    {
        if (!SqlFactAttribute.Enabled) return;
        await Execute(Local + "Database=master", $"CREATE DATABASE [{name}]");
        created = true;
        try
        {
            Orm = FreeSqlFactory.Create(Connection, "tests", false);
            if (!includeFixtures) return;
            Orm.CodeFirst.SyncStructure(typeof(Bucket), typeof(FileArea), typeof(FileForm), typeof(UploadSession),
                typeof(UploadChunk), typeof(ConsigneeNo), typeof(LoginLog),
                typeof(LinkWin.Ent.Bzss.FinsCg.BjTplInfo), typeof(LinkWin.Ent.Bzss.FinsCg.BjTplItem3Qty), typeof(LinkWin.Ent.Bzss.FinsCg.BjTplItem4Dlv), typeof(LinkWin.Ent.Bzss.FinsCg.BjTplItem),
                typeof(LinkWin.Ent.Bzss.FinsXs.BjTplInfo), typeof(LinkWin.Ent.Bzss.FinsXs.BjTplItem3Qty), typeof(LinkWin.Ent.Bzss.FinsXs.BjTplItem4Dlv), typeof(LinkWin.Ent.Bzss.FinsXs.BjTplItem),
                typeof(LinkWin.Ent.Bzss.FinsCg.BjInfo), typeof(LinkWin.Ent.Bzss.FinsCg.BjItem3Qty), typeof(LinkWin.Ent.Bzss.FinsCg.BjItem4Dlv), typeof(LinkWin.Ent.Bzss.FinsCg.BjItem),
                typeof(LinkWin.Ent.Bzss.FinsXs.BjInfo), typeof(LinkWin.Ent.Bzss.FinsXs.BjItem3Qty), typeof(LinkWin.Ent.Bzss.FinsXs.BjItem4Dlv), typeof(LinkWin.Ent.Bzss.FinsXs.BjItem));
            await Sql(Script("FileMaintenance.sql"));
            await Sql(Script("FileMaintenance.sql"));
            await Sql(Script("Fixtures.sql"));
            await Sql("""
                CREATE TABLE dbo.tb_Auth_User(Id int,IsAdmin bit,IsDeleted bit,IsActived bit);
                CREATE TABLE dbo.tb_Auth_AppsInfo(Id int,AppsCode varchar(20),IsDeleted bit);
                CREATE TABLE dbo.tb_Auth_AppsUser(UserId int,AppsId int,IsAdmin bit,IsDeleted bit,BegDate date,EndDate date);
                INSERT dbo.tb_Auth_User VALUES(1,0,0,1);
                INSERT dbo.tb_Auth_AppsInfo VALUES(1,'BZSS',0);
                """);
            foreach (var code in new[] { "AUTH", "OFF", "DEL" })
                await Orm.Insert(new ConsigneeNo
                {
                    ConsigneeId = 1, CustPortId = 3, AuthzNo = code,
                    IsActived = code != "OFF", IsDeleted = code == "DEL",
                    BegDate = DateTime.Today, EndDate = DateTime.Today.AddDays(7)
                }).ExecuteAffrowsAsync();

            // Run the repository's SQLCMD schema and view, keeping the database guard in place.
            var schema = Script("OrderSchema.sql").Replace(":ON ERROR EXIT", "")
                .Replace(":r doc/sql/OrderPaymentApply.sql", Script("OrderPaymentApply.sql"))
                .Replace("DB_NAME() <> N'LinkWinBzss'", $"DB_NAME() <> N'{name}'")
                .Replace(":r doc/sql/vw_Order_BaseInfoHy.sql", Script("vw_Order_BaseInfoHy.sql"));
            await Sql(schema);
            foreach (var area in new[] { "Base", "Bzss", "Logs" })
            {
                var jobs = Script($"Jobs{area}.sql").Replace($"N'LinkWin{area}'", $"N'{name}'");
                await Sql(jobs);
                await Sql(jobs);
            }
            await Sql("create table TestMessageApps(Id int, AppsCode varchar(20), IsDeleted bit); insert TestMessageApps values(2,'BZSS',0)");
            foreach (var file in new[] { "MsgBase.sql", "MsgInbox.sql", "MsgMasar.sql" })
            {
                var sql = Script(file).Replace("N'LinkWinBase'", $"N'{name}'").Replace("N'LinkWinBzss'", $"N'{name}'")
                    .Replace("LinkWinBase.dbo.", "dbo.").Replace("LinkWinBzss.dbo.", "dbo.")
                    .Replace("tb_Auth_AppsInfo", "TestMessageApps");
                await Sql(sql);
                await Sql(sql);
            }
            // Exercise both directions before handing the shared fixture to any test.
            var references = Script("BzssReferenceIds.sql")
                .Replace("DB_NAME() <> N'LinkWinBzss'", $"DB_NAME() <> N'{name}'");
            await Sql(references.Replace("DECLARE @Reverse bit = 0", "DECLARE @Reverse bit = 1"));
            await Sql(references);
        }
        catch
        {
            await DisposeAsync();
            throw;
        }
    }

    private static string Script(string file) => File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "Sql", file));

    public Task Sql(string sql) => Execute(Connection, sql);

    private static async Task Execute(string connection, string sql)
    {
        await using var db = new SqlConnection(connection);
        await db.OpenAsync();
        foreach (var batch in Regex.Split(sql, @"(?im)^[ \t]*GO[ \t]*\r?$"))
        {
            if (string.IsNullOrWhiteSpace(batch)) continue;
            await using var command = new SqlCommand(batch, db);
            await command.ExecuteNonQueryAsync();
        }
    }

    public async Task DisposeAsync()
    {
        if (!created) return;
        Orm?.Dispose();
        await Execute(Local + "Database=master", $"DROP DATABASE [{name}]");
        created = false;
    }
}
