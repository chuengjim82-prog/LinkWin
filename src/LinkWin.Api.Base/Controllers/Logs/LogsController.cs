using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Dtos.Logs;
using LinkWin.Ent.Logs;
using LinkWin.Serv.Logs;

namespace LinkWin.Api.Base.Controllers.Logs;

[ApiController, Authorize(Policy = "LogsAdmin"), ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public abstract class LogsController<T>(ILogService logs) : ControllerBase where T : LogEntry
{
    [HttpGet]
    public Task<PagedResult<LogSummary>> Page([FromQuery] LogQuery query) => logs.List<T>(query, HttpContext.RequestAborted);

    [HttpGet("{id:long}")]
    public Task<T> Detail(long id) => logs.Detail<T>(id, HttpContext.RequestAborted);
}
