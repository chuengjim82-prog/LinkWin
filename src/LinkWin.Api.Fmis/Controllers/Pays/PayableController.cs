using LinkWin.Dtos.Fmis.Common;
using LinkWin.Serv.Fmis.Fins;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Fmis.Controllers.Pays;

[ApiController, Authorize, Route("api/pays/payable")]
public sealed class PayableController(IFinanceDeskService service) : ControllerBase
{
    [HttpGet]
    public Task<object> Page([FromQuery] DeskQuery query, CancellationToken ct) => service.PageAsync("Payable",query,ct);
}
