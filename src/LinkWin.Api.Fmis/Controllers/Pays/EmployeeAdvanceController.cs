using LinkWin.Dtos.Fmis.Common;
using LinkWin.Serv.Fmis.Fins;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Fmis.Controllers.Pays;

[ApiController, Authorize, Route("api/pays/employee-advance")]
public sealed class EmployeeAdvanceController(IFinanceDeskService service) : ControllerBase
{
    [HttpGet]
    public Task<object> Page([FromQuery] DeskQuery query, CancellationToken ct) => service.PageAsync("EmployeeAdvance",query,ct);

    [HttpGet("choices")]
    public Task<object> Choices(CancellationToken ct) => service.ChoicesAsync("EmployeeAdvance",ct);

    [HttpPost("advance")]
    public Task<int> Advance([FromBody] DeskCommand command) => service.ExecuteAsync("Advance",command);
}
