using Microsoft.AspNetCore.Mvc;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Api.Base.Controllers.Auth;

public partial class DataRolesController
{
    [HttpGet("{role:int}/grants")]
    public Task<object> Grants(int role, CancellationToken ct) => _svc.Grants(role, ct);

    [HttpPost("{role:int}/members")]
    public Task<int> Member(int role, [FromBody] DataGrant input) => _svc.ChangeGrant(role, true, input, false);

    [HttpPost("{role:int}/rules")]
    public Task<int> Rule(int role, [FromBody] DataGrant input) => _svc.ChangeGrant(role, false, input, false);

    [HttpPut("{role:int}/rules/batch")]
    public Task<int> Batch(int role, [FromBody] DataRuleBatch input, CancellationToken ct)
        => _svc.BatchRules(role, input, ct);

    [HttpDelete("{role:int}/{kind:regex(^(members|rules)$)}/{id:int}")]
    public Task<int> Remove(int role, string kind, int id) => _svc.ChangeGrant(role,
        string.Equals(kind, "members", StringComparison.OrdinalIgnoreCase),
        new(id, 0, null, null, 0, 0, false, null, null), true);
}
