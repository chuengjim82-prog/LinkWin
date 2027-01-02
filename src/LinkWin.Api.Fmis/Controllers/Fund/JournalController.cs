using LinkWin.Core.Dtos;
using LinkWin.Dtos.Fmis.Common;
using LinkWin.Serv.Fmis.Fund;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Fmis.Controllers.Fund;

[ApiController, Authorize, Route("api/fund/journal")]
public sealed class JournalController(IJournalService service) : ControllerBase
{
    [HttpGet]
    public Task<PagedResult<FinanceEntry>> Page(int page = 1, int size = 20, string? keyword = null) =>
        service.PageAsync("Journal", page, size, keyword, HttpContext.RequestAborted);

}
