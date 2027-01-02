using LinkWin.Dtos.Fmis.Common;
using LinkWin.Serv.Fmis.Fins;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Fmis.Controllers.Fins;

[ApiController, Authorize, Route("api/fins/desk")]
public sealed class DeskController(IFinanceDeskService service) : ControllerBase
{
    [HttpPost("follow-up")]
    public Task<int> FollowUp([FromBody] FollowUpCommand command) => service.FollowUpAsync(command);

    [HttpGet]
    public Task<object> Page([FromQuery] DeskQuery query, CancellationToken ct) => service.PageAsync("Desk",query,ct);

}
