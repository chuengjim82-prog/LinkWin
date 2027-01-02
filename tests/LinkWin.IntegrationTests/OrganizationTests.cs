using System.Data.Common;
using FreeSql;
using LinkWin.Api.Shared.Services;
using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Ent.Base.Auth;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repo.Base.Auth;
using LinkWin.Serv.Base.Auth;
using LinkWin.Service.Localization;
using Microsoft.Extensions.Caching.Memory;

namespace LinkWin.IntegrationTests;

public class OrganizationRulesTests
{
    private static readonly Department[] Departments = [new() { Id = 1 }, new() { Id = 2, ParentId = 1 }];

    [Fact]
    public void RejectsCyclesAndMissingParents()
    {
        OrganizationRules.CheckParent(Departments, 0, 2);
        Assert.Throws<BusinessException>(() => OrganizationRules.CheckParent(Departments, 1, 2));
        Assert.Throws<BusinessException>(() => OrganizationRules.CheckParent(Departments, 2, 3));
    }

    [Fact]
    public void PrimaryAndMembershipRangesAreInclusive()
    {
        var day = new DateTime(2026, 12, 25);
        var a = new DeptEmplCreateDto { DeptId = 1, IsPrimary = true, EndDate = day };
        var b = new DeptEmplCreateDto { DeptId = 2, IsPrimary = true, BegDate = day };
        Assert.Throws<BusinessException>(() => OrganizationRules.CheckAssignments([a,b], Departments));
        b.BegDate = day.AddDays(1);
        OrganizationRules.CheckAssignments([a,b], Departments);
        b.IsPrimary = false;
        b.BegDate = null;
        OrganizationRules.CheckAssignments([a,b], Departments);
        b.DeptId = 1;
        Assert.Throws<BusinessException>(() => OrganizationRules.CheckAssignments([a,b], Departments));
        b.IsActived = false;
        OrganizationRules.CheckAssignments([a,b], Departments);
        Assert.True(OrganizationRules.Includes(day, day, day));
    }
}

[Collection(nameof(TestDatabase))]
public class OrganizationTests(TestDatabase db)
{
    // 仅使用隔离测试库事务。禁止让共享多语言实现访问 LinkWinBase。
    private sealed class TestStore(IFreeSql orm) : ILanguageStore
    {
        private sealed class Session(DbTransaction tx) : ILanguageWriteSession
        {
            public DbTransaction Transaction => tx;
            public Task<int> CreateAsync(TextChange input) => throw new NotSupportedException();
            public Task UpdateAsync(int id, TextChange input) => throw new NotSupportedException();
            public Task DeleteAsync(int id) => throw new NotSupportedException();
        }

        public async Task<T> WriteAsync<T>(Func<ILanguageWriteSession,Task<T>> work, CancellationToken ct, bool business)
        {
            using var unit = orm.CreateUnitOfWork();
            var result = await work(new Session(unit.GetOrBeginTransaction()));
            unit.Commit();
            return result;
        }

        public Task<IReadOnlyList<LanguageOption>> OptionsAsync(CancellationToken ct) =>
            Task.FromResult<IReadOnlyList<LanguageOption>>([LanguageResourceService.Chinese]);
        public Task<List<TranslationRow>> ReadAsync(LangAreaType type, int[]? ids, int? appsId, CancellationToken ct) =>
            Task.FromResult(new List<TranslationRow>());
        public Task<List<int>> SearchAsync(int areaId, string keyword, CancellationToken ct) => throw new NotSupportedException();
    }

    [SqlFact]
    public async Task EmployeeAndAssignmentsAreAtomic()
    {
        var orm = db.Orm;
        orm.CodeFirst.SyncStructure(typeof(Employee), typeof(Department), typeof(DeptEmpl), typeof(Company), typeof(User));
        var dept = (int)await orm.Insert(new Department { DeptCode="TestOffice", DeptType=7, IsActived=true,
            CreateTime=DateTime.UtcNow }).ExecuteIdentityAsync();
        using var cache = new MemoryCache(new MemoryCacheOptions());
        var service = new OrganizationService(new OrganizationRepository(orm, db.User),
            new LanguageResourceService(new TestStore(orm), new LanguageContext(), new LanguageCache(cache)));
        var dto = new EmployeeCreateDto { EmpCode="TestA", EmpName="测试", EmpStatus=1,
            Assignments=[new() { DeptId=dept, EmpType=1, IsPrimary=true }] };
        var id = await service.Employee(0, dto, null);
        var read = await orm.Select<Employee>().Where(e=>e.Id==id).FirstAsync();
        Assert.Equal("",read.Phone);
        Assert.Equal(0,read.AuthUserId);
        Assert.Equal(0,read.CompanyId);
        var version = read.CreateTime.Ticks.ToString();
        var link = await orm.Select<DeptEmpl>().Where(a=>a.EmpId==id).FirstAsync();
        Assert.Equal(dept,link.DeptId);
        dto.CompanyId = int.MaxValue;
        await Assert.ThrowsAsync<BusinessException>(()=>service.Employee(id,dto,version));
        dto.CompanyId = (int)await orm.Insert(new Company { Code="TEST", NameLc="测试公司", ExpDate=DateTime.Today,
            CreateTime=DateTime.UtcNow }).ExecuteIdentityAsync();
        dto.EmpName="不应保存";
        dto.Assignments[0].Id=link.Id+100;
        await Assert.ThrowsAsync<BusinessException>(()=>service.Employee(id,dto,version));
        Assert.Equal("测试",(await orm.Select<Employee>().Where(e=>e.Id==id).FirstAsync()).EmpName);
        dto.Assignments[0].Id=link.Id;
        dto.EmpName="调岗";
        dto.Assignments[0].EndDate=new DateTime(2025,1,1);
        await service.Employee(id,dto,version);
        Assert.Equal("调岗",(await orm.Select<Employee>().Where(e=>e.Id==id).FirstAsync()).EmpName);
        var directory = System.Text.Json.JsonSerializer.SerializeToElement(await service.Directory(default));
        Assert.False(directory.GetProperty("Departments")[0].TryGetProperty("CompanyId", out _));
        var employee = directory.GetProperty("Employees")[0];
        Assert.Equal(dto.CompanyId, employee.GetProperty("CompanyId").GetInt32());
        Assert.False(employee.GetProperty("Assignments")[0].GetProperty("Effective").GetBoolean());
        dto.CompanyId = 0;
        await service.Employee(id, dto, employee.GetProperty("Version").GetString());
        Assert.Equal(0, (await orm.Select<Employee>().Where(e=>e.Id==id).FirstAsync()).CompanyId);
    }
}
