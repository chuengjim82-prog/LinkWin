using LinkWin.Dtos.Bzss.Finis;
using LinkWin.Serv.Bzss.Finis;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Bzss.Controllers.FinsCg;

[Authorize, ApiController, Route("api/finscg/payable")]
public class PayableController(ISettlementService service) : ControllerBase
{
    [HttpPost("view")]
    public Task<object> Read(SettlementRequest input, CancellationToken ct) =>
        service.Execute("AP", "view", input, ct);

    [HttpPost("edit")]
    public Task<object> Edit(SettlementRequest input, CancellationToken ct) =>
        service.Execute("AP", "edit", input, ct);

    [HttpPost("approve")]
    public Task<object> Approve(SettlementRequest input, CancellationToken ct) =>
        service.Execute("AP", "approve", input, ct);

    [HttpPost("configure")]
    public Task<object> Configure(SettlementRequest input, CancellationToken ct) =>
        service.Execute("AP", "configure", input, ct);
}
