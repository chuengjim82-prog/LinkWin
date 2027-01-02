using LinkWin.Dtos.Fmis.Common;
using LinkWin.Serv.Fmis.Fins;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Fmis.Controllers.Pays;

[ApiController, Authorize, Route("api/pays/pay-write-off")]
public sealed class PayWriteOffController(IFinanceDeskService service) : ControllerBase
{
    [HttpGet]
    public Task<object> Page([FromQuery] DeskQuery query, CancellationToken ct) => service.PageAsync("PayWriteOff",query,ct);

    [HttpGet("choices")]
    public Task<object> Choices(CancellationToken ct) => service.ChoicesAsync("PayWriteOff",ct);

    [HttpPost("payapply")]
    public Task<int> PayApply([FromBody] DeskCommand command) => service.ExecuteAsync("PayApply",command);

    [HttpPost("offset")]
    public Task<int> Offset([FromBody] DeskCommand command) => service.ExecuteAsync("Offset",command);

    [HttpPost("undo")]
    public Task<int> Undo([FromBody] DeskCommand command)
    {
        command.Scope = "PayWriteOff";
        return service.ExecuteAsync("Undo",command);
    }
}
