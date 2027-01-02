using LinkWin.Repo.Base.Msg;
using LinkWin.Repo.Base.Basc;
using LinkWin.Repo.Base.Jobs;
using LinkWin.Repo.Bzss.Order;
using LinkWin.Repository;
using LinkWin.Serv.Bzss.Order;

namespace LinkWin.IntegrationTests;

[Collection(nameof(TestDatabase))]
public class JobsTests(TestDatabase db)
{
    sealed class SystemUser : ICurrentUser
    {
        public int UserId => 0;
        public string UserNic => "Jobs.Masar";
        public IReadOnlyList<string> Permissions => [];
        public bool IsAuthenticated => true;
    }

    sealed class Fake : IMasarClient
    {
        public MasarOutcome Outcome;
        public int Calls;
        public Func<Task>? During;
        public async Task<MasarResult> Lookup(string number, CancellationToken ct)
        {
            Calls++;
            if (During != null) await During();
            return new(Outcome, number, DateTimeOffset.Parse("2026-01-03T01:10:00+03:00"));
        }
    }

    [Fact]
    public void RequiresIdentityAndTime()
    {
        Assert.Equal(MasarOutcome.Mismatch, new MasarResult(MasarOutcome.Online, "A1").Validate("A001"));
        Assert.Equal(MasarOutcome.MissingTime, new MasarResult(MasarOutcome.Online, "A001").Validate("A001"));
    }

    [SqlFact]
    public async Task MenuAndResultSeedsCanBeReplayed()
    {
        await using var fixture = new TestDatabase();
        await fixture.InitializeAsync(false);
        await fixture.Sql("""
            create table tb_Auth_AppsInfo(Id int,AppsCode varchar(20),IsDeleted bit);
            insert tb_Auth_AppsInfo values(1,'BASE',0);
            create table tb_Basc_Language(Id int,LangCode varchar(10),IsDeleted bit);
            insert tb_Basc_Language values(1,'en',0),(2,'ar',0);
            create table tb_Basc_LangArea(Id int,AppsId int,AreaCode varchar(100),IsDeleted bit);
            insert tb_Basc_LangArea values(1,0,'Basc.OptionKind',0),(2,0,'Basc.OptionItem',0);
            create table tb_Basc_LangItem(Id int identity,AreaId int,TextName nvarchar(100),TextCode varchar(100),DefaultVal nvarchar(100) COLLATE Chinese_PRC_CI_AS,
                SortIndex int,IsDeleted bit,CreatorId int,CreatorNic varchar(100),CreateTime datetime);
            insert tb_Basc_LangItem(AreaId) values(3),(4);
            create table tb_Basc_LangText(LangItemId int,LanguageId int,LangTextVal nvarchar(100),IsDeleted bit,CreatorId int,CreatorNic varchar(100),CreateTime datetime);
            create table tb_Basc_OptionKind(Id int identity,AppsId int,KindCode varchar(100),NameLtId int,NameLtCn nvarchar(250) COLLATE Chinese_PRC_CI_AS,
                SortIndex int,IsDeleted bit,CreatorId int,CreatorNic varchar(100),CreateTime datetime);
            create table tb_Basc_OptionItem(Id int identity,KindId int,ItemCode varchar(100),NameLtId int,NameLtCn nvarchar(250) COLLATE Chinese_PRC_CI_AS,
                SortIndex int,IsDeleted bit,CreatorId int,CreatorNic varchar(100),CreateTime datetime);
            create table tb_Auth_CrudInfo(Id int identity,AppsId int,ParentId int,CrudCode varchar(100),NameLtId int,NameLtCn nvarchar(250) COLLATE Chinese_PRC_CI_AS,
                CrudType int,DataInfoId int,SortIndex int,IsDeleted bit,CreatorId int,CreatorNic varchar(100),CreateTime datetime);
            insert tb_Auth_CrudInfo(AppsId,CrudCode,NameLtId,IsDeleted) values(1,'settings.options.view',2,0);
            create table tb_Auth_CrudItem(ParentId int,CrudInfoId int,Method varchar(10),Action varchar(20),ApiPath varchar(200),
                IsDeleted bit,CreatorId int,CreatorNic varchar(100),CreateTime datetime);
            create table tb_Auth_AppsMenu(Id int identity,AppsId int,ParentId int,CrudInfoId int,MenuCode varchar(100),NameLtId int,
                NameLtCn nvarchar(250) COLLATE Chinese_PRC_CI_AS,MenuType varchar(10),IconName varchar(100) not null,RoutePath varchar(200),OpenType int,
                SortIndex int,IsHided bit,AllowAny bit,IsDeleted bit,CreatorId int,CreatorNic varchar(100),CreateTime datetime);
            insert tb_Auth_AppsMenu(AppsId,MenuCode,NameLtId,IsDeleted,IconName) values(1,'settings',1,0,'SettingOutlined');
            """);
        foreach (var script in new[] { "JobMenu.sql", "JobRunResult.sql", "MsgOptions.sql", "MsgMenu.sql" })
        {
            var sql = File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "Sql", script))
                .Replace("DB_NAME() <> N'LinkWinBase'", "DB_NAME() NOT LIKE 'LinkWinTests[_]%'");
            await fixture.Sql(sql);
            await fixture.Sql(sql);
        }
        await fixture.Sql("""
            if (select count(*) from tb_Auth_CrudItem)<>10 or (select count(*) from tb_Auth_AppsMenu)<>6
                or (select count(*) from tb_Auth_CrudItem i join tb_Auth_CrudInfo c on c.Id=i.CrudInfoId
                    where c.CrudCode='settings.messages.send' and i.Action='send')<>2
                or (select count(*) from tb_Basc_OptionItem)<>15 throw 51000,'Seed count mismatch',1;
            """);
    }

    [SqlFact]
    public async Task LeaseRecoveryAndDelivery()
    {
        var config = db.Config;
        config["Db:Base"] = config["Db:Logs"] = config["Db:Bzss"];
        var store = new JobRepository(config);
        var first = Guid.NewGuid();
        var second = Guid.NewGuid();
        await store.Sync("test", "Demo", "Test", default);
        Assert.Null(await store.Claim("test", "Demo", first, "a", default));
        async Task<System.Text.Json.JsonElement> Settings()
        {
            var page = await store.Page("jobs", "Demo", 1, 20, default);
            return System.Text.Json.JsonSerializer.SerializeToElement(page).GetProperty("items")[0];
        }
        var row = await Settings();
        var id = row.GetProperty("id").GetInt32();
        var version = row.GetProperty("version").GetBytesFromBase64();
        Assert.True(await store.Change(id, version, true, 60, 7, 120, false, db.User, default));
        Assert.False(await store.Change(id, version, false, 60, 7, 120, false, db.User, default));
        await store.Sync("test", "Demo", "Test", default);
        Assert.Equal(7, (await store.Claim("test", "Demo", first, "a", default))?.Size);
        Assert.Null(await store.Claim("test", "Demo", second, "b", default));
        Assert.True(await store.Renew(first, "a", default));
        await db.Sql("update tb_Jobs_BgService set LeaseUntil='20000101' where JobCode='Demo'");
        await store.Recover("test", default);
        Assert.NotNull(await store.Claim("test", "Demo", second, "b", default));
        await store.Finish(first, "a", 1, 1, 0, "old");
        Assert.True(await store.Renew(second, "b", default));
        await store.Finish(second, "b", 1, 1, 0, "ok");
        await store.Flush(true, default);
        await store.Flush(true, default);
        await store.Page("runs", "Demo", 1, 20, default);
        await store.Page("masar", null, 1, 20, default);
        Assert.True(await store.Change(id, (await Settings()).GetProperty("version").GetBytesFromBase64(), true, 60, 7, 120, true, db.User, default));
        await db.Sql("if (select count(*) from tb_Logs_JobRun where JobCode='Demo')<>2 throw 51000,'History',1");
    }

    internal static async Task Poll(TestDatabase db, int id, string version)
    {
        var config = db.Config;
        config["Db:Logs"] = config["Db:Bzss"];
        config["Jobs:EnvCode"] = "test";
        config["Masar:Enabled"] = "true";
        var client = new Fake();
        var system = new SystemUser();
        await using var repo = new SeaRepository(config, system);
        await using var human = new SeaRepository(config, db.User);
        var codes = new CodexRepository(db.Orm, db.User);
        var service = new SeaOrderService(repo, system, config, codes, masar: client);
        var manual = new SeaOrderService(human, db.User, config, codes, masar: client);
        Assert.Empty(await service.DueMasar(10, default));
        await db.Sql($"insert tb_Order_MasarOwner values(1,'test'); update tb_Order_BaseInfo set OperatorId={db.User.UserId} where Id={id}");
        Assert.Contains(id, await service.DueMasar(10, default));
        var run = Guid.NewGuid();
        client.Outcome = MasarOutcome.Online;
        client.During = () => db.Sql($"update tb_Order_BaseInfo set UpdateTime=sysutcdatetime() where Id={id}");
        Assert.Equal("Stale", await service.QueryMasar(id, null, run, default));
        await db.Sql($"if exists(select 1 from tb_Msgs_Message where BizId={id}) throw 51000,'Stale notice',1");
        var detail = System.Text.Json.JsonSerializer.SerializeToElement(await manual.Detail(id));
        version = detail.GetProperty("header").GetProperty("RowVer").GetString()!;
        client.During = async () => Assert.Equal("Skipped", await service.QueryMasar(id, null, run, default));
        foreach (var result in new[]{MasarOutcome.Pending,MasarOutcome.Invalid,MasarOutcome.Multiple,
            MasarOutcome.MissingTime,MasarOutcome.Timeout,MasarOutcome.Limited,MasarOutcome.Unauthorized})
        {
            client.Outcome = result;
            Assert.Equal(result.ToString(), await manual.QueryMasar(id, version, null, default));
            Assert.DoesNotContain(id, await service.DueMasar(10, default));
            if (result == MasarOutcome.Limited)
            {
                await Assert.ThrowsAsync<LinkWin.Core.Dtos.BusinessException>(() => manual.QueryMasar(id, version, null, default));
                await db.Sql($"update tb_Order_Waybill set MasarNextAt='20000101' where OrderId={id}");
            }
        }
        client.Outcome = MasarOutcome.Online;
        Assert.Equal("Confirm", await manual.QueryMasar(id, version, null, default));
        client.During = null;
        await db.Sql($"""
            if not exists(select 1 from tb_Order_Waybill where OrderId={id} and MasarSeenAt is null
                and MasarCandidateAt='2026-01-02T22:10:00' and MasarCheckCount=8) throw 51000,'Candidate',1;
            update tb_Order_Waybill set MasarPaused=0 where OrderId={id};
            update tb_Order_ServiceAttn set IsNeedful=1,ServStatusId=130 where OrderId={id};
            """);
        config["Masar:AutoRegister"] = "true";
        Assert.Equal("Documents", await service.QueryMasar(id, null, run, default));
        await db.Sql($"update tb_Order_ServiceAttn set IsNeedful=0 where OrderId={id};update tb_Order_Waybill set MasarNextAt=null where OrderId={id}");
        await db.Sql("update TestMessageApps set IsDeleted=1");
        Assert.Equal("Registered", await service.QueryMasar(id, null, run, default));
        await db.Sql($"""
            if not exists(select 1 from tb_Order_MasarMsgOutbox where OrderId={id} and ResultCode='Registered')
                throw 51000,'Missing retry event',1;
            update TestMessageApps set IsDeleted=0;
            """);
        await new JobRepository(config).DeliverMessages(default);
        await new JobRepository(config).DeliverMessages(default);
        Assert.Equal(9, client.Calls);
        Assert.DoesNotContain(id, await service.DueMasar(10, default));
        config["Db:Base"] = config["Db:Bzss"];
        var inbox = new MessageRepository(config);
        var uid = db.User.UserId;
        var notices = await inbox.Inbox(2, uid, "all", 1, 100, default);
        var notice = Assert.Single(notices, row => Equals(row["bizId"], id) && Equals(row["msgCode"], "Order.Masar.Registered"));
        Assert.Contains(notices, row => Equals(row["bizId"], id) && Equals(row["msgCode"], "Order.Masar.Documents") && Equals(row["isHandled"], true));
        var mid = (int)notice["id"]!;
        Assert.False(await inbox.Change(2, uid+1, "other", mid, "read", default));
        Assert.False(await inbox.Change(1, uid, "wrong app", mid, "read", default));
        Assert.True(await inbox.Change(2, uid, "owner", mid, "read", default));
        Assert.DoesNotContain(await inbox.Inbox(2, uid, "unread", 1, 100, default), row => Equals(row["id"], mid));
        var logs = new JobRepository(config);
        var connection = config["Db:Logs"];
        config["Db:Logs"] = "invalid-test-connection";
        await Assert.ThrowsAsync<ArgumentException>(() => logs.Flush(false, default));
        config["Db:Logs"] = connection;
        await logs.Flush(false, default);
        await logs.Flush(false, default);
        await db.Sql($"""
            if not exists(select 1 from tb_Order_Waybill where OrderId={id} and MasarSource=2
                and DeadlineAt='2026-01-03T22:10:00') throw 51000,'Registration',1;
            if (select count(*) from tb_Logs_OrderMasar where OrderId={id})<>11 throw 51000,'Logs',1;
            delete tb_Order_MasarOwner;
            """);
    }
}
