using LinkWin.Dtos.Fmis.Common;
using LinkWin.Serv.Fmis.Fins;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Fmis.Controllers.Report;

[ApiController, Authorize, Route("api/report/ar-balance")]
public sealed class ArBalanceController(IFinanceDeskService service) : ControllerBase
{
    [HttpGet]
    public Task<object> Page([FromQuery] DeskQuery query, CancellationToken ct) => service.PageAsync("ArBalance",query,ct);
}
