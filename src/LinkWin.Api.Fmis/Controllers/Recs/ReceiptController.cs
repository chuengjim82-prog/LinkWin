using LinkWin.Dtos.Fmis.Common;
using LinkWin.Serv.Fmis.Fins;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Fmis.Controllers.Recs;

[ApiController, Authorize, Route("api/recs/receipt")]
public sealed class ReceiptController(IFinanceDeskService service) : ControllerBase
{
    [HttpGet]
    public Task<object> Page([FromQuery] DeskQuery query, CancellationToken ct) => service.PageAsync("Receipt",query,ct);

    [HttpGet("choices")]
    public Task<object> Choices(CancellationToken ct) => service.ChoicesAsync("Receipt",ct);

    [HttpPost("receive")]
    public Task<int> Receive([FromBody] DeskCommand command) => service.ExecuteAsync("Receive",command);

    [HttpPost("customerrefund")]
    public Task<int> CustomerRefund([FromBody] DeskCommand command) => service.ExecuteAsync("CustomerRefund",command);

    [HttpPost("supplierrefund")]
    public Task<int> SupplierRefund([FromBody] DeskCommand command) => service.ExecuteAsync("SupplierRefund",command);

    [HttpPost("claim")]
    public Task<int> Claim([FromBody] DeskCommand command) => service.ExecuteAsync("Claim",command);
}
