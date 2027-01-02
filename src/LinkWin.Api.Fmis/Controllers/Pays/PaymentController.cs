using LinkWin.Dtos.Fmis.Common;
using LinkWin.Serv.Fmis.Fins;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Fmis.Controllers.Pays;

[ApiController, Authorize, Route("api/pays/payment")]
public sealed class PaymentController(IFinanceDeskService service) : ControllerBase
{
    [HttpGet]
    public Task<object> Page([FromQuery] DeskQuery query, CancellationToken ct) => service.PageAsync("Payment",query,ct);

    [HttpGet("choices")]
    public Task<object> Choices(CancellationToken ct) => service.ChoicesAsync("Payment",ct);

    [HttpPost("payrequest")]
    public Task<int> PayRequest([FromBody] DeskCommand command) => service.ExecuteAsync("PayRequest",command);

    [HttpPost("prepay")]
    public Task<int> Prepay([FromBody] DeskCommand command) => service.ExecuteAsync("Prepay",command);

    [HttpPost("approve")]
    public Task<int> Approve([FromBody] DeskCommand command) => service.ExecuteAsync("Approve",command);

    [HttpPost("release")]
    public Task<int> Release([FromBody] DeskCommand command) => service.ExecuteAsync("Release",command);

    [HttpPost("pay")]
    public Task<int> Pay([FromBody] DeskCommand command) => service.ExecuteAsync("Pay",command);

    [HttpPost("return")]
    public Task<int> Return([FromBody] DeskCommand command) => service.ExecuteAsync("Return",command);
}
