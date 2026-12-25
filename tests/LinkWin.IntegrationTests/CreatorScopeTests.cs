using LinkWin.Api.Shared.Services;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Auth;
using LinkWin.Ent.Base.Base;
using Microsoft.Extensions.Configuration;

namespace LinkWin.IntegrationTests;

public class CreatorScopeTests(TestDatabase db) : IClassFixture<TestDatabase>
{
    [SqlFact]
    public async Task ScopeFollowsMembershipAndActiveAssignments()
    {
        var orm = db.Orm;
        orm.CodeFirst.SyncStructure(typeof(AppsInfo), typeof(User), typeof(CrudInfo), typeof(DataInfo),
            typeof(DataRole), typeof(DataRoleUser), typeof(DataRoleRule), typeof(DataRoleRuleItem),
            typeof(Department), typeof(DeptEmpl), typeof(Employee), typeof(Company));
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
            { ["Db:Base"] = db.Config["Db:Bzss"] }).Build();
        Task<int[]?> Read() => new CreatorScope(config, db.User).ResolveAsync("BZSS", "customer.view", default);
        async Task<int> Add<T>(T row) where T : class => (int)await orm.Insert(row).ExecuteIdentityAsync();
        var today = DateTime.Today;
        var app = await Add(new AppsInfo { AppsCode = "BZSS", CreateTime = today });
        var resource = await Add(new DataInfo { AppsId = app, DataType = 2, CreateTime = today });
        var feature = await Add(new CrudInfo { AppsId = app, CrudCode = "customer.view", CreateTime = today });
        Assert.Null(await Read());
        await orm.Update<CrudInfo>(feature).Set(f => f.DataInfoId, resource).ExecuteAffrowsAsync();
        Assert.Empty((await Read())!);
        var role = await Add(new DataRole { AppsId = app, IsActived = true, CreateTime = today });
        var member = await Add(new DataRoleUser { DataRoleId = role, AuthUserId = db.User.UserId, CreateTime = today });
        var rule = await Add(new DataRoleRule { DataInfoId = resource, DataRoleId = role,
            ScopeType = (byte)DataScope.Self, IsActived = true, CreateTime = today });
        Assert.Equal(new[] { 1 }, await Read());
        var root = await Add(new Department { DeptCode = "root", IsActived = true, CreateTime = today });
        var child = await Add(new Department { DeptCode = "child", ParentId = root, IsActived = true, CreateTime = today });
        foreach (var uid in new[] { 1, 2 })
        {
            var employee = await Add(new Employee { EmpCode = uid.ToString(), AuthUserId = uid, EmpStatus = 1, CreateTime = today });
            await Add(new DeptEmpl { DeptId = uid == 1 ? root : child, EmpId = employee, IsActived = true, CreateTime = today });
        }
        async Task Set(DataScope scope) =>
            await orm.Update<DataRoleRule>(rule).Set(r => r.ScopeType, (byte)scope).ExecuteAffrowsAsync();
        await Set(DataScope.Department);
        Assert.Equal(new[] { 1 }, await Read());
        await Set(DataScope.DepartmentTree);
        Assert.Equal(new[] { 1, 2 }, (await Read())!.Order());
        await orm.Update<DeptEmpl>().Where(x => x.DeptId == child).Set(x => x.EndDate, today.AddDays(-1)).ExecuteAffrowsAsync();
        Assert.Equal(new[] { 1 }, await Read());
        await Set(DataScope.All);
        Assert.Null(await Read());
        await orm.Update<DataRoleUser>(member).Set(x => x.EndDate, today.AddDays(-1)).ExecuteAffrowsAsync();
        Assert.Empty((await Read())!);
    }
}
