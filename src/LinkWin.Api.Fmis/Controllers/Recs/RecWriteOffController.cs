using LinkWin.Dtos.Fmis.Common;
using LinkWin.Serv.Fmis.Fins;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Fmis.Controllers.Recs;

[ApiController, Authorize, Route("api/recs/rec-write-off")]
public sealed class RecWriteOffController(IFinanceDeskService service) : ControllerBase
{
    [HttpGet]
    public Task<object> Page([FromQuery] DeskQuery query, CancellationToken ct) => service.PageAsync("RecWriteOff",query,ct);

    [HttpGet("choices")]
    public Task<object> Choices(CancellationToken ct) => service.ChoicesAsync("RecWriteOff",ct);

    [HttpPost("receiveapply")]
    public Task<int> ReceiveApply([FromBody] DeskCommand command) => service.ExecuteAsync("ReceiveApply",command);

    [HttpPost("offset")]
    public Task<int> Offset([FromBody] DeskCommand command) => service.ExecuteAsync("Offset",command);

    [HttpPost("undo")]
    public Task<int> Undo([FromBody] DeskCommand command)
    {
        command.Scope = "RecWriteOff";
        return service.ExecuteAsync("Undo",command);
    }
}
