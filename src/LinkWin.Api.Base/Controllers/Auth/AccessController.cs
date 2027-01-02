using LinkWin.Api.Base.Infrastructure;
using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repo.Base.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Base.Controllers.Auth;

[ApiController, Authorize, Route("api/auth")]
public sealed class AccessController(IUserRepository repo, ILanguageResourceService texts) : ControllerBase
{
    private IEnumerable<AppGrant> Managed => ((List<AppGrant>)HttpContext.Items["grants"]!)
        .Where(a=>a.IsAdmin || a.AppAdmin);

    private AppGrant Require(int id) => Managed.SingleOrDefault(a=>a.Id==id)
        ?? throw new BusinessException(MessageKeys.AppAdminDenied,ApiCodes.Forbidden);

    [HttpGet("app-access")]
    public async Task<object> Apps(CancellationToken ct)
    {
        var apps = Managed.ToList();
        if (apps.Count==0) throw new BusinessException(MessageKeys.NoManagedApps,ApiCodes.Forbidden);
        var names = await texts.ResolveDisplayNamesAsync(apps.Select(a => (a.NameLtId, a.NameLtCn)),ct);
        return apps.Select(a=>new {a.Id,Name=names.GetValueOrDefault(a.NameLtId)??a.AppsCode, CanDelegate=a.IsAdmin}).ToList();
    }

    [HttpGet("app-access/{id:int:min(1)}")]
    public Task<object> Members(int id,CancellationToken ct) => repo.Members(id,Require(id).IsAdmin,ct);

    public record GrantInput(bool Granted,bool IsAdmin,DateTime? BegDate,DateTime? EndDate);

    public record BatchInput(int[] UserIds, bool Granted, bool IsAdmin, DateTime? BegDate, DateTime? EndDate);

    [HttpPut("app-access/{id:int:min(1)}/users")]
    public Task Batch(int id, BatchInput input, CancellationToken ct)
    {
        Require(id);
        return repo.SetMembers(id, input.UserIds, input.Granted
            ? new AppAccess(id, input.IsAdmin, input.BegDate, input.EndDate) : null, ct);
    }

    [HttpPut("app-access/{id:int:min(1)}/users/{uid:int:min(1)}")]
    public Task Save(int id,int uid,GrantInput input)
    {
        Require(id);
        return repo.SetMember(id,uid,input.Granted ? new AppAccess(id,input.IsAdmin,input.BegDate,input.EndDate) : null);
    }

    private Guid Current => Guid.Parse(User.FindFirst("sid")!.Value);

    [HttpGet("session"),Authorize(Policy="AccountAdmin")]
    public Task<object> Sessions(CancellationToken ct) => repo.Sessions(Current,ct);

    [HttpDelete("session/{id:int:min(1)}"),Authorize(Policy="AccountAdmin")]
    public Task Disconnect(int id) => repo.Disconnect(id,Current);
}
