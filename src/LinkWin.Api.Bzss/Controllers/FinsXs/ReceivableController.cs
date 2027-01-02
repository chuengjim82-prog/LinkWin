using LinkWin.Dtos.Bzss.Finis;
using LinkWin.Serv.Bzss.Finis;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Bzss.Controllers.FinsXs;

[Authorize, ApiController, Route("api/finsxs/receivable")]
public class ReceivableController(ISettlementService service) : ControllerBase
{
    [HttpPost("view")]
    public Task<object> Read(SettlementRequest input, CancellationToken ct) =>
        service.Execute("AR", "view", input, ct);

    [HttpPost("edit")]
    public Task<object> Edit(SettlementRequest input, CancellationToken ct) =>
        service.Execute("AR", "edit", input, ct);

    [HttpPost("approve")]
    public Task<object> Approve(SettlementRequest input, CancellationToken ct) =>
        service.Execute("AR", "approve", input, ct);

    [HttpPost("configure")]
    public Task<object> Configure(SettlementRequest input, CancellationToken ct) =>
        service.Execute("AR", "configure", input, ct);
}
