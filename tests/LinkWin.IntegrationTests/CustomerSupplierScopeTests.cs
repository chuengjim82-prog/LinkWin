using FreeSql;
using LinkWin.Api.Shared.Services;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Auth;
using LinkWin.Ent.Base.Basc;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using Microsoft.Extensions.Configuration;

namespace LinkWin.IntegrationTests;

public class CustomerSupplierScopeTests
{
    [SqlFact]
    public async Task CustomerAndSupplierRulesFilterCreatorsIndependently()
    {
        // 订单测试的同名表仅含少量引用字段，单独建表以覆盖完整实体及审计字段。
        await using var db = new TestDatabase();
        await db.InitializeAsync(includeFixtures: false);
        var orm = db.Orm;
        orm.CodeFirst.SyncStructure(typeof(Customer), typeof(Supplier), typeof(SupplierType), typeof(AppsInfo), typeof(User),
            typeof(CrudInfo), typeof(DataInfo), typeof(DataRole), typeof(DataRoleUser), typeof(DataRoleRule),
            typeof(DataRoleRuleItem), typeof(Department), typeof(DeptEmpl), typeof(Employee), typeof(Company));
        // 语言表也放在本次隔离测试库中，不访问开发库。
        orm.CodeFirst.SyncStructure(typeof(LangArea), typeof(LangText), typeof(LangTextItem), typeof(Language));
        orm.Aop.CommandBefore += (_, e) =>
            e.Command.CommandText = e.Command.CommandText.Replace("LinkWinBase.dbo.", "dbo.");
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
            { ["Db:Base"] = db.Config["Db:Bzss"] }).Build();
        var today = DateTime.Today;
        var me = db.User.UserId;
        const int peer = 12, junior = 13, other = 14;
        async Task<int> Add<T>(T row) where T : class => (int)await orm.Insert(row).ExecuteIdentityAsync();
        var app = await Add(new AppsInfo { AppsCode = "BZSS", CreateTime = today });
        var role = await Add(new DataRole { AppsId = app, IsActived = true, CreateTime = today });
        var member = await Add(new DataRoleUser { DataRoleId = role, AuthUserId = me, CreateTime = today });
        async Task<int> Bind(string code, DataScope kind)
        {
            var resource = await Add(new DataInfo { AppsId = app, DataType = 2, DataCode = code, CreateTime = today });
            await Add(new CrudInfo { AppsId = app, CrudCode = code + ".view", DataInfoId = resource, CreateTime = today });
            return await Add(new DataRoleRule { DataRoleId = role, DataInfoId = resource,
                ScopeType = (byte)kind, IsActived = true, CreateTime = today });
        }
        var customers = await Bind("customer", DataScope.Self);
        var suppliers = await Bind("supplier", DataScope.Company);
        Task<int> CompanyId(string code) => Add(new Company { Code = code, CreateTime = today, ExpDate = today.AddYears(1) });
        var a = await CompanyId("A");
        var b = await CompanyId("B");
        var root = await Add(new Department { DeptCode = "root", IsActived = true, CreateTime = today });
        var child = await Add(new Department { DeptCode = "child", ParentId = root, IsActived = true, CreateTime = today });
        var outside = await Add(new Department { DeptCode = "outside", IsActived = true, CreateTime = today });
        var people = new Dictionary<int, (int Employee, int Customer, int Supplier)>();
        foreach (var uid in new[] { me, peer, junior, other })
        {
            var emp = await Add(new Employee { EmpCode = uid.ToString(), AuthUserId = uid, EmpStatus = 1,
                CompanyId = uid == other ? b : a, CreateTime = today });
            await Add(new DeptEmpl { EmpId = emp, DeptId = uid == other ? outside : uid == junior ? child : root,
                IsActived = true, CreateTime = today });
            var customer = await Add(new Customer { CreatorId = uid, Code = $"C-{uid}", SaleManId = me, CreateTime = today });
            var supplier = await Add(new Supplier { CreatorId = uid, Code = $"S-{uid}", CreateTime = today });
            people[uid] = (emp, customer, supplier);
        }
        async Task Set(int rule, DataScope kind) =>
            await orm.Update<DataRoleRule>(rule).Set(r => r.ScopeType, (byte)kind).ExecuteAffrowsAsync();
        Task<int> Target(int rule, int target) => Add(new DataRoleRuleItem { DataRoleRuleId = rule,
            TargetDataId = target, IsActived = true, CreateTime = today });
        async Task Check(int[] customerCreators, int[] supplierCreators)
        {
            var scope = new CreatorScope(config, db.User);
            var c = new CustomerRepository(orm, db.User, scope);
            var s = new SupplierRepository(orm, db.User, scope);
            var (ct, cr) = await c.PageAsync(1, 20, "C-");
            var (st, sr) = await s.PageAsync(1, 20, "S-");
            Assert.Equal(customerCreators.Length, ct);
            Assert.Equal(supplierCreators.Length, st);
            Assert.Equal(customerCreators, cr.Select(x => x.CreatorId).Order());
            Assert.Equal(supplierCreators, sr.Select(x => x.CreatorId).Order());
        }
        await Check([me], [me, peer, junior]);
        await Set(customers, DataScope.Department);
        await Check([me, peer], [me, peer, junior]);
        // 同一部门可跨公司。部门范围按任职关系计算，本公司范围按员工 CompanyId 计算。
        var assignment = await Add(new DeptEmpl { EmpId = people[other].Employee, DeptId = root,
            IsActived = true, CreateTime = today });
        await Check([me, peer, other], [me, peer, junior]);
        await orm.Update<DeptEmpl>(assignment).Set(x => x.IsActived, false).ExecuteAffrowsAsync();
        await Set(customers, DataScope.DepartmentTree);
        await Set(suppliers, DataScope.Companies);
        var companyTarget = await Target(suppliers, b);
        await Check([me, peer, junior], [other]);
        await Set(customers, DataScope.Departments);
        var deptTarget = await Target(customers, root);
        await Check([me, peer], [other]);
        await orm.Update<DataRoleRuleItem>(deptTarget).Set(x => x.IncludeChildren, true).ExecuteAffrowsAsync();
        await Check([me, peer, junior], [other]);
        await orm.Update<Department>(child).Set(x => x.IsActived, false).ExecuteAffrowsAsync();
        await Check([me, peer], [other]);
        await orm.Update<DataRoleRuleItem>(deptTarget).Set(x => x.IsActived, false).ExecuteAffrowsAsync();
        await Set(customers, DataScope.Employees);
        await Target(customers, people[peer].Employee);
        await Check([peer], [other]);

        var request = new CreatorScope(config, db.User);
        var c = new CustomerRepository(orm, db.User, request);
        var s = new SupplierRepository(orm, db.User, request);
        var allowedC = people[peer].Customer;
        var allowedS = people[other].Supplier;
        var deniedC = people[other].Customer;
        var deniedS = people[peer].Supplier;
        Assert.Equal(allowedC, Assert.Single((await c.PageAsync(1, 10, null, [allowedC, deniedC])).items).Id);
        Assert.Equal(allowedS, Assert.Single((await s.PageAsync(1, 10, null, [allowedS, deniedS])).items).Id);
        foreach (var supplierId in new[] { allowedS, deniedS })
        {
            foreach (var code in new[] { "CustAgent", "TransAgent", "Inactive", "Deleted" })
                await Add(new SupplierType
                {
                    SupplierId = supplierId, SuppType = code, CreateTime = today,
                    IsActived = code != "Inactive", IsDeleted = code == "Deleted"
                });
        }
        foreach (var code in new[] { "CustAgent", "TransAgent" })
        {
            var filtered = await s.PageAsync(1, 10, null, suppType: code);
            Assert.Equal(1, filtered.total);
            Assert.Equal(allowedS, Assert.Single(filtered.items).Id);
        }
        Assert.Empty((await s.PageAsync(1, 10, null, suppType: "Inactive")).items);
        Assert.Empty((await s.PageAsync(1, 10, null, suppType: "Deleted")).items);
        Assert.Equal(2, (await s.TypesAsync([allowedS], default)).Count);
        orm.CodeFirst.SyncStructure(typeof(OptionKind), typeof(OptionItem));
        var kind = await Add(new OptionKind { AppsId = app, KindCode = "SuppType", CreateTime = today });
        await Add(new OptionItem { KindId = kind, ItemCode = "Warehouse", CreateTime = today });
        using (var work = orm.CreateUnitOfWork())
        {
            var tx = work.GetOrBeginTransaction();
            await s.PrepareAsync(allowedS, tx);
            await s.ReplaceTypesAsync(allowedS, ["CustAgent", "Warehouse"], tx);
            work.Commit();
        }
        var saved = await s.TypesAsync([allowedS], default);
        Assert.Equal(["CustAgent", "Warehouse"], saved.Select(x => x.SuppType).ToArray());
        Assert.Empty((await s.PageAsync(1, 10, null, suppType: "TransAgent")).items);
        Assert.Equal(allowedS, Assert.Single((await s.PageAsync(1, 10, "Warehouse")).items).Id);

        static async Task Forbidden(Func<Task> action) =>
            Assert.Equal(ApiCodes.Forbidden, (await Assert.ThrowsAsync<BusinessException>(action)).Code);
        await Forbidden(() => c.GetAsync(deniedC));
        await Forbidden(() => s.GetAsync(deniedS));
        await Forbidden(() => c.UpdateAsync(new Customer { Id = deniedC, CreatorId = peer }));
        await Forbidden(() => s.UpdateAsync(new Supplier { Id = deniedS, CreatorId = other }));
        await Forbidden(() => c.SoftDeleteAsync(deniedC));
        await Forbidden(() => s.SoftDeleteAsync(deniedS));
        await Forbidden(() => c.InsertAsync(new Customer { CreatorId = peer }));
        await Forbidden(() => s.InsertAsync(new Supplier { CreatorId = other }));
        var customerRow = (await c.GetAsync(allowedC))!;
        var supplierRow = (await s.GetAsync(allowedS))!;
        customerRow.CreatorId = supplierRow.CreatorId = me;
        customerRow.Remark = supplierRow.Remark = "updated";
        Assert.Equal(1, await c.UpdateAsync(customerRow));
        Assert.Equal(1, await s.UpdateAsync(supplierRow));
        Assert.Equal(peer, (await c.GetAsync(allowedC))!.CreatorId);
        Assert.Equal(other, (await s.GetAsync(allowedS))!.CreatorId);
        await orm.Update<Employee>(people[peer].Employee).Set(x => x.CompanyId, b).ExecuteAffrowsAsync();
        await Check([peer], [peer, other]);
        await orm.Update<Employee>(people[peer].Employee).Set(x => x.LeaveDate, today.AddDays(-1)).ExecuteAffrowsAsync();
        await Check([], [other]);
        await orm.Update<DataRoleRuleItem>(companyTarget).Set(x => x.IsActived, false).ExecuteAffrowsAsync();
        await Check([], []);
        await Set(customers, DataScope.Self);
        await Set(suppliers, DataScope.Self);
        var own = new CreatorScope(config, db.User);
        var ownC = new CustomerRepository(orm, db.User, own);
        var ownS = new SupplierRepository(orm, db.User, own);
        var newC = await ownC.InsertAsync(new Customer { Code = "C-NEW", CreatorId = other });
        var newS = await ownS.InsertAsync(new Supplier { Code = "S-NEW", CreatorId = other });
        Assert.Equal(me, (await ownC.GetAsync(newC))!.CreatorId);
        Assert.Equal(me, (await ownS.GetAsync(newS))!.CreatorId);
        await ownC.SoftDeleteAsync(newC);
        await ownS.SoftDeleteAsync(newS);
        await Check([me], [me]);
        var additional = await Add(new DataRole { AppsId = app, IsActived = true, CreateTime = today });
        await Add(new DataRoleUser { DataRoleId = additional, AuthUserId = me, CreateTime = today });
        var supplierResource = await orm.Select<DataRoleRule>().Where(r => r.Id == suppliers).FirstAsync(r => r.DataInfoId);
        var extraRule = await Add(new DataRoleRule { DataRoleId = additional, DataInfoId = supplierResource,
            ScopeType = (byte)DataScope.Companies, IsActived = true, CreateTime = today });
        await Target(extraRule, b);
        await Set(suppliers, DataScope.Company);
        await Check([me], [me, junior, other]);
        await orm.Update<DataRole>(additional).Set(r => r.IsActived, false).ExecuteAffrowsAsync();
        await Check([me], [me, junior]);
        await orm.Update<DataRoleUser>(member).Set(x => x.EndDate, today.AddDays(-1)).ExecuteAffrowsAsync();
        await Check([], []);
    }
}
