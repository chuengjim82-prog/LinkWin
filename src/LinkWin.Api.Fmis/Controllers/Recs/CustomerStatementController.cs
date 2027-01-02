using LinkWin.Dtos.Fmis.Common;
using LinkWin.Serv.Fmis.Fins;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Fmis.Controllers.Recs;

[ApiController, Authorize, Route("api/recs/customer-statement")]
public sealed class CustomerStatementController(IFinanceDeskService service) : ControllerBase
{
    [HttpGet]
    public Task<object> Page([FromQuery] DeskQuery query, CancellationToken ct) => service.PageAsync("CustomerStatement",query,ct);

    [HttpGet("choices")]
    public Task<object> Choices(CancellationToken ct) => service.ChoicesAsync("CustomerStatement",ct);

    [HttpPost("statementar")]
    public Task<int> StatementAR([FromBody] DeskCommand command) => service.ExecuteAsync("StatementAR",command);

    [HttpPost("replyar")]
    public Task<int> ReplyAR([FromBody] DeskCommand command) => service.ExecuteAsync("ReplyAR",command);
}
