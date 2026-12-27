using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.AspNetCore.Routing.Patterns;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Api.Base.Infrastructure;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repo.Base.Auth;
using Microsoft.Extensions.Configuration;

namespace LinkWin.IntegrationTests;

public class FunctionPermissionTests(TestDatabase db) : IClassFixture<TestDatabase>
{
    [Fact]
    public void AdminPoliciesRequireBaseAndExplicitGrants()
    {
        var ctx = new DefaultHttpContext();
        ctx.User = new ClaimsPrincipal(new ClaimsIdentity([new Claim("app","BASE")], "test"));
        ctx.Request.Method = "GET";
        ctx.SetEndpoint(new RouteEndpoint(_ => Task.CompletedTask,
            RoutePatternFactory.Parse("api/auth/user"),0,EndpointMetadataCollection.Empty,"users"));
        ctx.Items["grants"] = new List<AppGrant> { new("BASE","BASE",false,1,null,AppAdmin:true) };
        ctx.Items[typeof(FunctionPermissions)] = new FunctionPermissions();
        Assert.False(FunctionGuard.CanManage(ctx));
        ctx.Items["grants"] = new List<AppGrant> { new("BASE","BASE",true,1,null) };
        Assert.True(FunctionGuard.CanManage(ctx));
        ctx.User = new ClaimsPrincipal(new ClaimsIdentity([new Claim("app","BZSS")], "test"));
        Assert.False(FunctionGuard.CanManage(ctx));
    }

    [SqlFact]
    public async Task PermissionsFollowApplicationMembershipDatesAndRoleState()
    {
        var orm = db.Orm;
        orm.CodeFirst.SyncStructure(typeof(CrudRole),typeof(CrudInfo),typeof(CrudItem),
            typeof(CrudRoleUser),typeof(CrudRoleCrud),typeof(User));
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string,string?>
            { ["Db:Base"] = db.Config["Db:Bzss"] }).Build();
        var today = DateTime.Today;
        var uid = (int)await orm.Insert(new User { UserName="operator", IsActived=true, CreateTime=today }).ExecuteIdentityAsync();
        var role = (int)await orm.Insert(new CrudRole { AppsId=1, RoleCode="test", IsActived=true, CreateTime=today }).ExecuteIdentityAsync();
        async Task<int> Function(int app, int parent) => (int)await orm.Insert(new CrudInfo {
            AppsId=app, ParentId=parent, CrudCode=Guid.NewGuid().ToString("N"), CreateTime=today }).ExecuteIdentityAsync();
        var page = await Function(1,0);
        var edit = await Function(1,page);
        var delete = await Function(1,page);
        var other = await Function(2,0);
        var members = new CrudRoleUserRepository(orm,db.User);
        var grants = new CrudRoleCrudRepository(orm,db.User);
        var items = new CrudItemRepository(orm,db.User);
        var member = new CrudRoleUser { AuthUserId=uid, CrudRoleId=role, BegDate=today, EndDate=today };
        var memberId = await members.InsertAsync(member);
        await Assert.ThrowsAsync<BusinessException>(() => members.InsertAsync(new CrudRoleUser { AuthUserId=uid, CrudRoleId=role }));
        await Assert.ThrowsAsync<BusinessException>(() => grants.InsertAsync(new CrudRoleCrud { CrudRoleId=role, CrudInfoId=other }));
        await items.InsertAsync(new CrudItem { CrudInfoId=page, Method="GET", ApiPath="/api/basc/company", Action="query" });
        var pageGrant = await grants.InsertAsync(new CrudRoleCrud { CrudRoleId=role, CrudInfoId=page });
        var item = new CrudItem { CrudInfoId=edit, Method="put", ApiPath="/api/basc/company/{id:int}", Action="Edit" };
        await items.InsertAsync(item);
        await items.InsertAsync(new CrudItem { CrudInfoId=delete, Method="DELETE", ApiPath=item.ApiPath, Action="delete" });
        await Assert.ThrowsAsync<BusinessException>(() => items.InsertAsync(new CrudItem {
            CrudInfoId=page, Method="PUT", ApiPath="/api/basc/company/{key}", Action="update" }));
        Task<FunctionPermissions> Read() => FunctionPermissions.Load(new PermissionRepository(config),1,uid,default);
        const string route = "api/Basc/company/{key:int}";
        using var services = new ServiceCollection().AddSingleton<IConfiguration>(config)
            .AddScoped<IPermissionRepository, PermissionRepository>().BuildServiceProvider();
        async Task<int> Invoke(bool forwarded, string method = "PUT")
        {
            var ctx = new DefaultHttpContext { RequestServices=services };
            ctx.User = new ClaimsPrincipal(new ClaimsIdentity([new Claim("app","BASE"), new Claim("sub",uid.ToString())], "test"));
            ctx.Items["grants"] = new List<AppGrant> { new("BASE","BASE",false,1,null) };
            ctx.Request.Method = forwarded ? "GET" : method;
            ctx.Request.Path = forwarded ? "/api/auth/me" : "/api/basc/company/3";
            ctx.SetEndpoint(new RouteEndpoint(_ => Task.CompletedTask, RoutePatternFactory.Parse(
                forwarded ? "api/auth/me" : route),0,EndpointMetadataCollection.Empty,"test"));
            if (forwarded)
            {
                ctx.Request.Headers["X-LinkWin-Route"] = route;
                ctx.Request.Headers["X-LinkWin-Method"] = method;
            }
            await FunctionGuard.Check(ctx, c => { c.Response.StatusCode=204; return Task.CompletedTask; });
            return ctx.Response.StatusCode;
        }
        Assert.Equal(403,await Invoke(false));
        Assert.Equal(403,await Invoke(true));
        var snapshot = await Read();
        Assert.True(snapshot.AllowsList("company.view"));
        Assert.False(snapshot.Allows("PUT",route));
        Assert.True(snapshot.Allows("GET",route));
        Assert.False(snapshot.ExplicitlyAllows("GET",route));
        Assert.False(snapshot.ExplicitlyAllows("PUT",route));
        List<MenuTreeDto> menus = [new() { CrudInfoId=page },new() { CrudInfoId=edit },new() { IsDirectory=true,
            Children=[new() { CrudInfoId=other }] }];
        snapshot.Filter(menus);
        Assert.Equal(new[] { "delete", "edit" }, Assert.Single(menus).DeniedActions.Order());
        var grant = await grants.InsertAsync(new CrudRoleCrud { CrudRoleId=role, CrudInfoId=edit });
        Assert.True((await Read()).Allows("PUT",route));
        Assert.True((await Read()).ExplicitlyAllows("PUT",route));
        Assert.Equal(204,await Invoke(false));
        Assert.Equal(204,await Invoke(true));
        Assert.Equal(403,await Invoke(false, "DELETE"));
        Assert.Equal(403,await Invoke(true, "DELETE"));
        List<MenuTreeDto> editable = [new() { CrudInfoId=page }];
        (await Read()).Filter(editable);
        Assert.Equal("delete", Assert.Single(Assert.Single(editable).DeniedActions));
        await Assert.ThrowsAsync<BusinessException>(() => grants.InsertAsync(new CrudRoleCrud { CrudRoleId=role, CrudInfoId=edit }));
        member.Id=memberId;
        member.EndDate=today.AddDays(-1);
        await Assert.ThrowsAsync<BusinessException>(() => members.UpdateAsync(member));
        member.BegDate=null;
        await members.UpdateAsync(member);
        Assert.False((await Read()).Allows("PUT",route));
        member.EndDate=null;
        await members.UpdateAsync(member);
        await orm.Update<CrudRole>().Where(r => r.Id == role).Set(r => r.IsActived,false).ExecuteAffrowsAsync();
        Assert.False((await Read()).Allows("PUT",route));
        await orm.Update<CrudRole>().Where(r => r.Id == role).Set(r => r.IsActived,true).ExecuteAffrowsAsync();
        Assert.True((await Read()).Allows("PUT",route));
        await grants.SoftDeleteAsync(grant);
        Assert.False((await Read()).Allows("PUT",route));
        Assert.Equal(403,await Invoke(false));
        await grants.SoftDeleteAsync(pageGrant);
        var revoked = await Read();
        Assert.False(revoked.AllowsList("company.view"));
        List<MenuTreeDto> hidden = [new() { CrudInfoId=page }];
        revoked.Filter(hidden);
        Assert.Empty(hidden);
    }
}
