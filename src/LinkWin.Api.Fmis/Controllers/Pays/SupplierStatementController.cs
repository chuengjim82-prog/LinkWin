using LinkWin.Dtos.Fmis.Common;
using LinkWin.Serv.Fmis.Fins;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Fmis.Controllers.Pays;

[ApiController, Authorize, Route("api/pays/supplier-statement")]
public sealed class SupplierStatementController(IFinanceDeskService service) : ControllerBase
{
    [HttpGet]
    public Task<object> Page([FromQuery] DeskQuery query, CancellationToken ct) => service.PageAsync("SupplierStatement",query,ct);

    [HttpGet("choices")]
    public Task<object> Choices(CancellationToken ct) => service.ChoicesAsync("SupplierStatement",ct);

    [HttpPost("statementap")]
    public Task<int> StatementAP([FromBody] DeskCommand command) => service.ExecuteAsync("StatementAP",command);

    [HttpPost("replyap")]
    public Task<int> ReplyAP([FromBody] DeskCommand command) => service.ExecuteAsync("ReplyAP",command);
}
