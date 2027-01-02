using LinkWin.Dtos.Fmis.Common;
using LinkWin.Serv.Fmis.Fins;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Fmis.Controllers.Bank;

[ApiController, Authorize, Route("api/bank/reconcile")]
public sealed class ReconcileController(IFinanceDeskService service) : ControllerBase
{
    [HttpGet]
    public Task<object> Page([FromQuery] DeskQuery query, CancellationToken ct) => service.PageAsync("Reconcile",query,ct);

    [HttpGet("choices")]
    public Task<object> Choices(CancellationToken ct) => service.ChoicesAsync("Reconcile",ct);

    [HttpPost("match")]
    public Task<int> Match([FromBody] DeskCommand command) => service.ExecuteAsync("Match",command);

    [HttpPost("unmatch")]
    public Task<int> Unmatch([FromBody] DeskCommand command) => service.ExecuteAsync("Unmatch",command);
}
