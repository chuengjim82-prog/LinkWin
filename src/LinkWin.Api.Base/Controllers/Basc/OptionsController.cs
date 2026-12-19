using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Basc;
using LinkWin.Serv.Base.Basc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Base.Controllers.Basc;

[ApiController, Authorize, Route("api/basc/options")]
public sealed class OptionsController(IOptionItemService items) : ControllerBase
{
    [HttpGet("{kindCode}")]
    public Task<PagedResult<OptionItemDto>> Lookup(string kindCode, [FromQuery] PagedQuery query) =>
        items.LookupAsync(User.FindFirst("app")!.Value, kindCode, query, HttpContext.RequestAborted);
}
