using LinkWin.Repo.Base.Auth;
using System.Reflection;
using System.Security.Claims;
using LinkWin.Api.Base.Controllers.Basc;
using LinkWin.Api.Base.Infrastructure;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Auth;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repo.Base.Basc;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc.Controllers;
using Microsoft.AspNetCore.Routing;
using Microsoft.AspNetCore.Routing.Patterns;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace LinkWin.IntegrationTests;

public class CompanyScopeTests(TestDatabase db) : IClassFixture<TestDatabase>
{
    [SqlFact]
    public async Task CompanyListAndItemRoutesRespectResourceBindingAndMembership()
    {
        var orm = db.Orm;
        orm.CodeFirst.SyncStructure(typeof(Company), typeof(Employee), typeof(CrudInfo), typeof(CrudItem),
            typeof(CrudRole), typeof(CrudRoleUser), typeof(CrudRoleCrud), typeof(DataInfo), typeof(DataRole),
            typeof(DataRoleUser), typeof(DataRoleRule), typeof(DataRoleRuleItem));
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
            { ["Db:Base"] = db.Config["Db:Bzss"] }).Build();
        using var services = new ServiceCollection().AddSingleton<IConfiguration>(config)
            .AddScoped<IPermissionRepository, PermissionRepository>()
            .AddScoped<CompanyScope>().BuildServiceProvider();
        var today = DateTime.Today;
        var uid = db.User.UserId;
        const int app = 1;
        async Task<int> Add<T>(T row) where T : class => (int)await orm.Insert(row).ExecuteIdentityAsync();
        Task<int> Create(string code) => Add(new Company { Code = code, NameLc = code,
            IsActived = true, CreateTime = today, ExpDate = today.AddYears(1) });
        var first = await Create("SCOPE-A");
        var second = await Create("SCOPE-B");
        var feature = await Add(new CrudInfo { AppsId = app, CrudCode = "company.view", CreateTime = today });
        var job = await Add(new CrudRole { AppsId = app, IsActived = true, CreateTime = today });
        var membership = await Add(new CrudRoleUser { CrudRoleId = job, AuthUserId = uid, CreateTime = today });
        await Add(new CrudRoleCrud { CrudRoleId = job, CrudInfoId = feature, CreateTime = today });
        const string list = CompanyController.ListRoute;
        const string detail = list + "/{id:int}";
        // 给测试账号全部公司操作，单独验证数据范围拦截。
        foreach (var (verb, route) in new[] { ("GET", list), ("GET", detail), ("PUT", detail),
                     ("DELETE", detail), ("POST", list) })
            await Add(new CrudItem { CrudInfoId = feature, Method = verb, ApiPath = route, CreateTime = today });

        async Task<int> Request(string method, int? id = null, int[]? expected = null)
        {
            using var scope = services.CreateScope();
            var ctx = new DefaultHttpContext { RequestServices = scope.ServiceProvider };
            ctx.User = new ClaimsPrincipal(new ClaimsIdentity(
                [new Claim("app", "BASE"), new Claim("sub", uid.ToString())], "test"));
            ctx.Items["grants"] = new List<AppGrant> { new("BASE", "BASE", false, app, null) };
            ctx.Request.Method = method;
            ctx.Request.Path = "/" + list + (id.HasValue ? "/" + id : "");
            if (id.HasValue) ctx.Request.RouteValues["id"] = id.Value.ToString();
            var action = new ControllerActionDescriptor { ControllerTypeInfo = typeof(CompanyController).GetTypeInfo() };
            ctx.SetEndpoint(new RouteEndpoint(_ => Task.CompletedTask,
                RoutePatternFactory.Parse(id.HasValue ? detail : list), 0, new EndpointMetadataCollection(action), "companies"));
            await FunctionGuard.Check(ctx, async c =>
            {
                if (expected != null)
                {
                    var repo = new CompanyRepository(orm, db.User, c.RequestServices.GetRequiredService<CompanyScope>());
                    var (total, rows) = await repo.PageAsync(1, 1, "SCOPE-");
                    Assert.Equal(expected.Length, total);
                    Assert.Equal(expected.Take(1), rows.Select(x => x.Id));
                }
                c.Response.StatusCode = 204;
            });
            return ctx.Response.StatusCode;
        }

        Assert.Equal(204, await Request("GET", expected: [second, first]));
        var resource = await Add(new DataInfo { AppsId = app, DataType = 2, CreateTime = today });
        await orm.Update<CrudInfo>(feature).Set(f => f.DataInfoId, resource).ExecuteAffrowsAsync();
        Assert.Equal(204, await Request("GET", expected: []));
        var role = await Add(new DataRole { AppsId = app, IsActived = true, CreateTime = today });
        var member = await Add(new DataRoleUser { DataRoleId = role, AuthUserId = uid, CreateTime = today });
        var rule = await Add(new DataRoleRule { DataRoleId = role, DataInfoId = resource,
            ScopeType = (byte)DataScope.Companies, IsActived = true, CreateTime = today });
        await Add(new DataRoleRuleItem { DataRoleRuleId = rule, TargetDataId = first, IsActived = true, CreateTime = today });
        await Add(new DataRoleRuleItem { DataRoleRuleId = rule, TargetDataId = second, IsActived = false, CreateTime = today });
        Assert.Equal(204, await Request("GET", expected: [first]));
        foreach (var method in new[] { "GET", "PUT", "DELETE" })
        {
            Assert.Equal(204, await Request(method, first));
            Assert.Equal(403, await Request(method, second));
        }
        Assert.Equal(403, await Request("POST"));
        await orm.Update<DataRoleUser>(member).Set(u => u.EndDate, today.AddDays(-1)).ExecuteAffrowsAsync();
        Assert.Equal(204, await Request("GET", expected: []));
        Assert.Equal(403, await Request("GET", first));
        await orm.Update<DataRoleUser>(member).Set(u => u.EndDate, today).ExecuteAffrowsAsync();
        Assert.Equal(204, await Request("GET", first));
        async Task SetScope(DataScope value) =>
            await orm.Update<DataRoleRule>(rule).Set(r => r.ScopeType, (byte)value).ExecuteAffrowsAsync();
        await SetScope(DataScope.Company);
        Assert.Equal(204, await Request("GET", expected: []));
        var employee = await Add(new Employee { EmpCode = "SCOPE-EMP", AuthUserId = uid, CompanyId = second,
            EmpStatus = 1, CreateTime = today });
        Assert.Equal(204, await Request("GET", expected: [second]));
        await orm.Update<Employee>(employee).Set(e => e.CompanyId, first).ExecuteAffrowsAsync();
        Assert.Equal(204, await Request("GET", expected: [first]));
        Assert.Equal(403, await Request("GET", second));
        await SetScope(DataScope.DepartmentTree);
        Assert.Equal(204, await Request("GET", expected: []));
        await SetScope(DataScope.Company);
        await orm.Update<Employee>(employee).Set(e => e.LeaveDate, today.AddDays(-1)).ExecuteAffrowsAsync();
        Assert.Equal(204, await Request("GET", expected: []));
        await SetScope(DataScope.All);
        Assert.Equal(204, await Request("POST"));
        Assert.Equal(204, await Request("GET", expected: [second, first]));
        await orm.Update<CrudRoleUser>(membership).Set(u => u.IsDeleted, true).ExecuteAffrowsAsync();
        Assert.Equal(403, await Request("GET"));
    }
}
