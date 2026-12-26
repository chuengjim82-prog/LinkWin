using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repo.Base.Auth;

namespace LinkWin.IntegrationTests;

public class CrudGrantTests(TestDatabase db) : IClassFixture<TestDatabase>
{
    [SqlFact]
    public async Task CombinedSaveIsAtomicAndRejectsStaleOrCrossAppChanges()
    {
        var orm = db.Orm;
        orm.CodeFirst.SyncStructure(typeof(User), typeof(CrudRole), typeof(CrudInfo), typeof(AppsMenu),
            typeof(CrudRoleCrud), typeof(CrudRoleUser));
        var repo = new CrudRoleRepository(orm, db.User);
        var now = DateTime.UtcNow;
        var actor = await orm.Insert(new User { UserName = "super", IsAdmin = true, IsActived = true, CreateTime = now })
            .ExecuteIdentityAsync();
        Assert.Equal(db.User.UserId, (int)actor);
        var user = (int)await orm.Insert(new User { UserName = "member", IsActived = true, CreateTime = now })
            .ExecuteIdentityAsync();
        var role = (int)await orm.Insert(new CrudRole { RoleCode = "ops", AppsId = 2, CreateTime = now })
            .ExecuteIdentityAsync();
        async Task<int> Add(int app) => (int)await orm.Insert(new CrudInfo
            { AppsId = app, CrudCode = "customer.view", CreateTime = now }).ExecuteIdentityAsync();
        var page = await Add(2);
        var other = await Add(1);
        Task<CrudGrantRows> Load() => repo.ReadGrants(role, default);
        Task<int> Save(CrudGrantChange change) => repo.SaveGrants(role, change, default);
        var start = await Load();
        var change = new CrudGrantChange(start.Version, [page], [], [new(user, null, null)], []);
        await Assert.ThrowsAsync<BusinessException>(() => Save(change with { Add = [other] }));
        await Assert.ThrowsAsync<BusinessException>(() => Save(change with
            { Members = [new(user, now, now.AddDays(-1))] }));
        var unchanged = await Load();
        Assert.Empty(unchanged.Links);
        Assert.Empty(unchanged.Members);
        Assert.Equal(2, await Save(change));
        var saved = await Load();
        Assert.Equal(page, Assert.Single(saved.Links).CrudInfoId);
        Assert.Equal(user, Assert.Single(saved.Members).AuthUserId);
        await Assert.ThrowsAsync<BusinessException>(() => Save(new(start.Version, [], [page], [], [user])));
        Assert.Equal(saved.Version, (await Load()).Version);
        Assert.Equal(2, await Save(new(saved.Version, [], [page], [], [user])));
        Assert.Empty((await Load()).Links);
        Assert.Empty((await Load()).Members);
        var admin = (int)await orm.Insert(new CrudRole { RoleCode = CrudRole.AppAdminCode,
            IsSystem = true, IsActived = true, AppsId = 2, CreateTime = now }).ExecuteIdentityAsync();
        var adminRows = await repo.ReadGrants(admin, default);
        var combined = new CrudGrantChange(adminRows.Version, [page], [], [new(user, null, null)], []);
        await Assert.ThrowsAsync<BusinessException>(() => repo.SaveGrants(admin, combined, default));
        Assert.Equal(adminRows.Version, (await repo.ReadGrants(admin, default)).Version);
        Assert.Equal(1, await repo.SaveGrants(admin, combined with { Members = [] }, default));
    }
}
