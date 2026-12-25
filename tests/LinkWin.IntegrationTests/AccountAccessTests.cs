using LinkWin.Api.Base.Infrastructure;
using Microsoft.Extensions.Configuration;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Auth;
using LinkWin.Ent.Base.Base;
using LinkWin.Repo.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.IntegrationTests;

public class AccountAccessTests(TestDatabase db) : IClassFixture<TestDatabase>
{
    private sealed record Actor(int UserId) : ICurrentUser
    {
        public string UserNic => "tester";
        public IReadOnlyList<string> Permissions => [];
        public bool IsAuthenticated => true;
    }

    [SqlFact]
    public async Task BindingGrantsAndSessionsAreProtected()
    {
        var orm = db.Orm;
        orm.CodeFirst.SyncStructure(typeof(User), typeof(Employee), typeof(AppsInfo), typeof(AppsUser), typeof(AccountSession),
            typeof(Company), typeof(Department), typeof(DeptEmpl));
        // Only the isolated fixture has a partial session table. Complete it for the actual SSO queries.
        await orm.Ado.ExecuteNonQueryAsync("""
            ALTER TABLE dbo.tb_Auth_UserSession ADD RefreshTokenHash binary(32) NULL,
                PreviousHash binary(32) NULL, RotatedAt datetime2 NULL;
            ALTER TABLE dbo.tb_Auth_UserSession ADD DEFAULT SYSUTCDATETIME() FOR LoginTime;
            ALTER TABLE dbo.tb_Auth_UserSession ADD DEFAULT SYSUTCDATETIME() FOR LastActiveTime;
            ALTER TABLE dbo.tb_Auth_UserSession ADD DEFAULT 0 FOR IsRevoked;
            """);
        var repo = new UserRepository(orm, db.User);
        var today = DateTime.Today;
        var app = checked((int)await orm.Insert(new AppsInfo { AppsCode = "BASE", CreateTime = today }).ExecuteIdentityAsync());
        var emp = checked((int)await orm.Insert(new Employee { EmpName = "测试", CreateTime = today }).ExecuteIdentityAsync());
        User NewUser(string name) => new() { UserName = name, Email = name + "@example.com", IsActived = true };
        var admin = NewUser("only-admin");
        admin.IsAdmin = true;
        await repo.SaveWithAppsAsync(admin, null, null, false);
        admin.IsActived = false;
        await Assert.ThrowsAsync<BusinessException>(() => repo.SaveWithAppsAsync(admin, null, null, false));
        await Assert.ThrowsAsync<BusinessException>(() => repo.SoftDeleteAsync(admin.Id));
        var manager = await repo.SaveWithAppsAsync(NewUser("manager"), null, null, false, emp,
            [new AppAccess(app, true, today, today)]);
        await Assert.ThrowsAsync<BusinessException>(() => repo.SaveWithAppsAsync(NewUser("member"), null, null, false, emp));
        var uid = await repo.SaveWithAppsAsync(NewUser("member"), null, null, false);
        var sessions = new SsoSessions(new ConfigurationBuilder().AddInMemoryCollection(
            new Dictionary<string,string?> { ["Db:Base"] = db.Config["Db:Bzss"] }).Build());
        Assert.True(Assert.Single(await sessions.Grants(manager, includeLinkedApps: true)).AppAdmin);
        var scoped = new UserRepository(orm, new Actor(manager));
        var second = await repo.SaveWithAppsAsync(NewUser("another"), null, null, false);
        var standard = new AppAccess(app, false, today, today);
        await Assert.ThrowsAsync<BusinessException>(() => scoped.SetMembers(app, [uid, admin.Id], standard, default));
        Assert.Empty(await sessions.Grants(uid));
        await scoped.SetMembers(app, [uid, second], standard, default);
        Assert.Single(await sessions.Grants(uid));
        Assert.Single(await sessions.Grants(second));
        await Assert.ThrowsAsync<BusinessException>(() => scoped.SetMembers(app, [uid], standard, default));
        await Assert.ThrowsAsync<BusinessException>(() => scoped.SetMembers(app, [uid, manager], null, default));
        Assert.Single(await sessions.Grants(uid));
        await scoped.SetMembers(app, [uid, second], null, default);
        Assert.Empty(await sessions.Grants(uid));
        Assert.Empty(await sessions.Grants(second));
        Assert.NotNull(await repo.GetAsync(second));
        await Assert.ThrowsAsync<BusinessException>(() => scoped.SetMember(app, manager, null));
        await Assert.ThrowsAsync<BusinessException>(() => scoped.SetMember(app, uid, new(app, true, null, null)));
        await Assert.ThrowsAsync<BusinessException>(() => scoped.SetMember(app, uid, new(app, false, today, today.AddDays(-1))));
        await scoped.SetMember(app, uid, new(app, false, today, today));
        Assert.NotNull((await repo.AppOptionsAsync(uid)).Single(a => a.Id == app).Grant);
        Assert.False(Assert.Single(await sessions.Grants(uid, includeLinkedApps: true)).AppAdmin);
        var links = await repo.Links([manager, uid], default);
        Assert.Equal(emp, links.Single(l => l.UserId == manager).EmployeeId);
        Assert.Single(links.Single(l => l.UserId == uid).Apps);
        var legacy = new AppsUserRepository(orm, db.User);
        await Assert.ThrowsAsync<BusinessException>(() => legacy.InsertAsync(new AppsUser { UserId = uid, AppsId = app }));
        var account = (await repo.GetAsync(uid))!;
        var login = Guid.NewGuid();
        var cookie = SsoSessions.Parse(await sessions.Create(account, login, null))!;
        Assert.Equal(uid, (await sessions.Refresh(cookie, "BASE")).User.Id);
        await scoped.SetMember(app, uid, null);
        await Assert.ThrowsAsync<BusinessException>(() => sessions.Refresh(cookie, "BASE"));
        await scoped.SetMember(app, uid, new(app, false, today, today));
        var target = await orm.Select<AccountSession>().Where(s => s.SessionId == login).FirstAsync();
        await repo.Disconnect(target.Id, Guid.NewGuid());
        await Assert.ThrowsAsync<BusinessException>(() => sessions.Refresh(cookie, "BASE"));
        var next = SsoSessions.Parse(await sessions.Create(account, Guid.NewGuid(), null))!;
        account.Password = "changed";
        account.PwdSalt = "changed";
        await repo.UpdateAsync(account);
        await Assert.ThrowsAsync<BusinessException>(() => sessions.Refresh(next, "BASE"));
        await scoped.SetMember(app, uid, null);
        Assert.Empty(await sessions.Grants(uid, includeLinkedApps: true));
        Assert.Null((await repo.AppOptionsAsync(uid)).Single(a => a.Id == app).Grant);
        var root = new UserRepository(orm, new Actor(admin.Id));
        await root.SetMember(app, manager, new(app, true, null, today.AddDays(-1)));
        await Assert.ThrowsAsync<BusinessException>(() => scoped.SetMember(app, uid, new(app, false, null, null)));
        Assert.Empty(await sessions.Grants(manager, includeLinkedApps: true));
        var sid = Guid.NewGuid();
        var session = await orm.Insert(new AccountSession { UserId = manager, SessionId = sid, LoginTime = today,
            LastActiveTime = today, ExpireTime = today.AddDays(2) }).ExecuteIdentityAsync();
        await Assert.ThrowsAsync<BusinessException>(() => repo.Disconnect(session, sid));
        var row = (await repo.GetAsync(manager))!;
        row.IsActived = false;
        await repo.SaveWithAppsAsync(row, null, null, false, 0);
        Assert.True(await orm.Select<AccountSession>().AnyAsync(s => s.Id == session && s.IsRevoked));
        Assert.True(await orm.Select<Employee>().AnyAsync(e => e.Id == emp && e.AuthUserId == 0));
    }
}
