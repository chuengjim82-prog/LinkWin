using LinkWin.Dtos.Fmis.Common;
using LinkWin.Serv.Fmis.Fins;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Fmis.Controllers.Bank;

[ApiController, Authorize, Route("api/bank/transaction")]
public sealed class TransactionController(IFinanceDeskService service) : ControllerBase
{
    [HttpGet]
    public Task<object> Page([FromQuery] DeskQuery query, CancellationToken ct) => service.PageAsync("Transaction",query,ct);

    [HttpGet("choices")]
    public Task<object> Choices(CancellationToken ct) => service.ChoicesAsync("Transaction",ct);

    [HttpPost("import")]
    public Task<int> Import([FromBody] DeskCommand command) => service.ExecuteAsync("Import",command);

    [HttpPost("verifybank")]
    public Task<int> VerifyBank([FromBody] DeskCommand command) => service.ExecuteAsync("VerifyBank",command);
}
