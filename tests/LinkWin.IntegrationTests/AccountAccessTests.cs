using LinkWin.Api.Base.Infrastructure;
using Microsoft.Extensions.Configuration;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Auth;
using LinkWin.Ent.Base.Basc;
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
            typeof(Company), typeof(Department), typeof(DeptEmpl), typeof(CrudRole), typeof(CrudRoleUser));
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
        var role = (int)await orm.Insert(new CrudRole { AppsId = app, RoleCode = CrudRole.AppAdminCode,
            IsSystem = true, IsActived = true, CreateTime = today }).ExecuteIdentityAsync();
        var emp = checked((int)await orm.Insert(new Employee { EmpName = "测试", CreateTime = today }).ExecuteIdentityAsync());
        User NewUser(string name) => new() { UserName = name, Email = name + "@example.com", IsActived = true };
        var admin = NewUser("only-admin");
        admin.IsAdmin = true;
        // 首个超级管理员来自初始化数据，普通账号保存接口不能自行提权。
        admin.CreateTime = today;
        admin.Id = checked((int)await orm.Insert(admin).ExecuteIdentityAsync());
        repo = new UserRepository(orm, new Actor(admin.Id));
        admin.IsActived = false;
        await Assert.ThrowsAsync<BusinessException>(() => repo.SaveWithAppsAsync(admin, null, null, false));
        await Assert.ThrowsAsync<BusinessException>(() => repo.SoftDeleteAsync(admin.Id));
        var manager = await repo.SaveWithAppsAsync(NewUser("manager"), null, null, false, emp,
            [new AppAccess(app, true, today, today)]);
        Task<List<CrudRoleUser>> Members() => orm.Select<CrudRoleUser>()
            .Where(m => !m.IsDeleted && m.CrudRoleId == role).ToListAsync();
        var member = Assert.Single(await Members());
        Assert.Equal(manager, member.AuthUserId);
        Assert.Equal(today, member.BegDate);
        await repo.SetMember(app, manager, new(app, true, today, today));
        Assert.Equal(member.Id, Assert.Single(await Members()).Id);
        var direct = new CrudRoleUserRepository(orm, db.User);
        await Assert.ThrowsAsync<BusinessException>(() => direct.SoftDeleteAsync(member.Id));
        await Assert.ThrowsAsync<BusinessException>(() => repo.SaveWithAppsAsync(NewUser("member"), null, null, false, emp));
        var uid = await repo.SaveWithAppsAsync(NewUser("member"), null, null, false);
        var sessions = new SsoSessions(new SessionRepository(new ConfigurationBuilder().AddInMemoryCollection(
            new Dictionary<string,string?> { ["Db:Base"] = db.Config["Db:Bzss"] }).Build()));
        Assert.True(Assert.Single(await sessions.Grants(manager, includeLinkedApps: true)).AppAdmin);
        var scoped = new UserRepository(orm, new Actor(manager));
        var elevated = NewUser("elevated");
        elevated.IsAdmin = true;
        await Assert.ThrowsAsync<BusinessException>(() => scoped.SaveWithAppsAsync(elevated, null, null, false));
        await Assert.ThrowsAsync<BusinessException>(() => scoped.SaveWithAppsAsync(NewUser("grant"), null, [app], false));
        await Assert.ThrowsAsync<BusinessException>(() => scoped.SoftDeleteAsync(admin.Id));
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
        // 测试库含独立文件表，所有头像归属检查只能访问该库。
        orm.Aop.CommandBefore += (_, e) =>
            e.Command.CommandText = e.Command.CommandText.Replace("LinkWinFile.dbo.", "dbo.");
        var area = (int)await orm.Insert(new LinkWin.Ent.File.FileArea
        {
            AppName = "BASE", AreaName = "Auth", OwnerKey = "User", IsDeleted = false
        }).ExecuteIdentityAsync();
        var image = (int)await orm.Insert(new LinkWin.Ent.File.FileForm
        {
            FileAreaId = area, OwnerId = uid, FileType = "image/png", FileSize = 256, IsDeleted = false
        }).ExecuteIdentityAsync();
        await Assert.ThrowsAsync<BusinessException>(() => scoped.SetMyAvatarAsync(image, default));
        var self = new UserRepository(orm, new Actor(uid));
        await self.SetMyAvatarAsync(image, default);
        var profile = (await self.GetAsync(uid))!;
        Assert.Equal(image, profile.AvatarId);
        profile.AvatarId = 0;
        await repo.SaveWithAppsAsync(profile, null, null, false);
        var account = (await repo.GetAsync(uid))!;
        Assert.Equal(image, account.AvatarId);
        var login = Guid.NewGuid();
        var cookie = SsoSessions.Parse(await sessions.Create(account, login, null))!;
        var refreshed = await sessions.Refresh(cookie, "BASE");
        Assert.Equal(uid, refreshed.User.Id);
        Assert.Equal(image, refreshed.Grant.AvatarId);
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
        var updated = Assert.Single(await Members());
        Assert.Equal(member.Id, updated.Id);
        Assert.Null(updated.BegDate);
        Assert.Equal(today.AddDays(-1), updated.EndDate);
        await Assert.ThrowsAsync<BusinessException>(() => scoped.SetMember(app, uid, new(app, false, null, null)));
        Assert.Empty(await sessions.Grants(manager, includeLinkedApps: true));
        var sid = Guid.NewGuid();
        var session = await orm.Insert(new AccountSession { UserId = manager, SessionId = sid, LoginTime = today,
            LastActiveTime = today, ExpireTime = today.AddDays(2) }).ExecuteIdentityAsync();
        await Assert.ThrowsAsync<BusinessException>(() => repo.Disconnect(checked((int)session), sid));
        var row = (await repo.GetAsync(manager))!;
        row.IsActived = false;
        await repo.SaveWithAppsAsync(row, null, null, false, 0);
        Assert.True(await orm.Select<AccountSession>().AnyAsync(s => s.Id == session && s.IsRevoked));
        Assert.True(await orm.Select<Employee>().AnyAsync(e => e.Id == emp && e.AuthUserId == 0));
        await root.SetMember(app, manager, new(app, false, null, null));
        Assert.Empty(await Members());
        await root.SetMembers(app, [uid, second], new(app, true, today, null), default);
        Assert.Equal(2, (await Members()).Count);
        await root.SetMembers(app, [uid, second], null, default);
        Assert.Empty(await Members());
    }
}
