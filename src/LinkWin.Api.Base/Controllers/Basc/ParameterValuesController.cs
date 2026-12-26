using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Dtos.Base.Basc;
using LinkWin.Serv.Base.Basc;

namespace LinkWin.Api.Base.Controllers.Basc;

[ApiController, Authorize(Policy = "ParameterAdmin"), Route("api/basc/parameters/value")]
public sealed class ParameterValuesController(IParameterService service) : ControllerBase
{
    [HttpGet]
    public Task<ParameterValueDto?> Get([FromQuery] string paramCode) =>
        service.ResolveAsync(User.FindFirst("app")!.Value, paramCode, HttpContext.RequestAborted);
}
