using LinkWin.Dtos.Base.Auth;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Base.Controllers.Auth;

public partial class CrudRolesController
{
    [HttpGet("{id:int}/grants")]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    public Task<object> Grants(int id, CancellationToken ct) => _svc.Grants(id, ct);

    [HttpPut("{id:int}/grants")]
    public Task<int> SaveGrants(int id, [FromBody] CrudGrantDto input, CancellationToken ct)
        => _svc.SaveGrants(id, input, ct);
}
