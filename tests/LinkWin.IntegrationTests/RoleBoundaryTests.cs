using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repo.Base.Auth;

namespace LinkWin.IntegrationTests;

public class RoleBoundaryTests(TestDatabase db) : IClassFixture<TestDatabase>
{
    [SqlFact]
    public async Task DelegationChecksActorApplicationEntireRoleAndDataScope()
    {
        var orm = db.Orm;
        orm.CodeFirst.SyncStructure(typeof(User), typeof(AppsInfo), typeof(AppsUser), typeof(CrudRole),
            typeof(CrudInfo), typeof(CrudRoleUser), typeof(CrudRoleCrud), typeof(AppsMenu),
            typeof(DataRole), typeof(DataRoleUser), typeof(DataRoleRule), typeof(DataInfo));
        var now = DateTime.UtcNow;
        var uid = db.User.UserId;
        async Task<int> Insert<T>(T row) where T : class => (int)await orm.Insert(row).ExecuteIdentityAsync();
        Assert.Equal(uid, await Insert(new User { UserName = "operator", IsActived = true, CreateTime = now }));
        var peer = await Insert(new User { UserName = "peer", IsActived = true, CreateTime = now });
        var app = await Insert(new AppsInfo { AppsCode = "BASE", CreateTime = now });
        var other = await Insert(new AppsInfo { AppsCode = "BZSS", CreateTime = now });
        await Insert(new AppsUser { AppsId = app, UserId = uid, CreateTime = now });
        var access = await Insert(new AppsUser { AppsId = other, UserId = uid, CreateTime = now });
        Task<int> Role(string code, int appId) => Insert(new CrudRole
            { AppsId = appId, RoleCode = code, IsActived = true, CreateTime = now });
        var own = await Role("owner", app);
        var target = await Role("target", app);
        var remote = await Role("remote", other);
        var membership = await Insert(new CrudRoleUser { AuthUserId = uid, CrudRoleId = own, CreateTime = now });
        Task<int> Feature(string code) => Insert(new CrudInfo { AppsId = app, CrudCode = code, CreateTime = now });
        Task<int> Link(int role, int feature) => Insert(new CrudRoleCrud
            { CrudRoleId = role, CrudInfoId = feature, CreateTime = now });
        await Link(own, await Feature("auth.crud-roles.grant"));
        await Link(own, await Feature("auth.data-roles.grant"));
        var allowed = await Feature("allowed");
        var forbidden = await Feature("restricted");
        await Link(own, allowed);
        var roles = new CrudRoleRepository(orm, db.User);
        async Task<int> Save(int role, int[] add, int? user = null)
        {
            var snapshot = await roles.ReadGrants(role, default);
            return await roles.SaveGrants(role, new(snapshot.Version, add, [],
                user.HasValue ? [new(user.Value, null, null)] : [], []), default);
        }
        await Assert.ThrowsAsync<BusinessException>(() => Save(target, [allowed], uid));
        await Assert.ThrowsAsync<BusinessException>(() => Save(own, [], peer));
        await Assert.ThrowsAsync<BusinessException>(() => Save(target, [allowed, forbidden], peer));
        Assert.Empty((await roles.ReadGrants(target, default)).Links);
        Assert.Equal(2, await Save(target, [allowed], peer));
        await Link(target, forbidden);
        await Assert.ThrowsAsync<BusinessException>(() => Save(target, [], peer));
        await Assert.ThrowsAsync<BusinessException>(() => Save(remote, [], peer));
        await orm.Update<AppsUser>().Set(x => x.IsAdmin, true).Where(x => x.Id == access).ExecuteAffrowsAsync();
        Assert.Equal(1, await Save(remote, [], peer));
        await orm.Update<AppsUser>().Set(x => x.EndDate, DateTime.Today.AddDays(-1)).Where(x => x.Id == access).ExecuteAffrowsAsync();
        await Assert.ThrowsAsync<BusinessException>(() => Save(remote, [], peer));

        var data = new DataRoleRepository(orm, db.User);
        var source = await Insert(new DataRole { AppsId = app, RoleCode = "scope", IsActived = true, CreateTime = now });
        var dest = new DataRole { AppsId = app, RoleCode = "data", IsActived = true, CreateTime = now };
        dest.Id = await Insert(dest);
        var resource = await Insert(new DataInfo { AppsId = app, DataCode = "customers", DataType = 2, CreateTime = now });
        await Insert(new DataRoleUser { DataRoleId = source, AuthUserId = uid, CreateTime = now });
        var rule = await Insert(new DataRoleRule { DataRoleId = source, DataInfoId = resource,
            ScopeType = (byte)DataScope.Self, IsActived = true, CreateTime = now });
        async Task Check(int who)
        {
            using var unit = orm.CreateUnitOfWork();
            await data.CheckRoleWrite(unit.GetOrBeginTransaction(), dest, "grant", who, [resource]);
        }
        await Assert.ThrowsAsync<BusinessException>(() => Check(peer));
        await orm.Update<DataRoleRule>().Set(x => x.ScopeType, (byte)DataScope.All).Where(x => x.Id == rule).ExecuteAffrowsAsync();
        await Check(peer);
        await Assert.ThrowsAsync<BusinessException>(() => Check(uid));
        await orm.Update<CrudRoleUser>().Set(x => x.EndDate, DateTime.Today.AddDays(-1)).Where(x => x.Id == membership).ExecuteAffrowsAsync();
        await Assert.ThrowsAsync<BusinessException>(() => Check(peer));
    }
}
