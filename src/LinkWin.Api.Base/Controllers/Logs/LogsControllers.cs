using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Dtos.Logs;
using LinkWin.Ent.Logs;
using LinkWin.Serv.Logs;

namespace LinkWin.Api.Base.Controllers.Logs;

[ApiController, Route("api/logs/dashboard"), Authorize(Policy = "LogsAdmin")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class LogDashboardController(LogService logs) : ControllerBase
{
    [HttpGet]
    public Task<LogDashboard> Get([FromQuery] DashboardQuery query) => logs.Dashboard(query, HttpContext.RequestAborted);
}

[ApiController, Authorize(Policy = "LogsAdmin"), ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public abstract class LogsController<T>(LogService logs) : ControllerBase where T : LogEntry
{
    [HttpGet]
    public Task<PagedResult<LogSummary>> Page([FromQuery] LogQuery query) => logs.List<T>(query, HttpContext.RequestAborted);

    [HttpGet("{id:long}")]
    public Task<T> Detail(long id) => logs.Detail<T>(id, HttpContext.RequestAborted);
}

[Route("api/logs/login")]
public sealed class LoginLogController(LogService logs) : LogsController<LoginLog>(logs) { }

[Route("api/logs/access")]
public sealed class AccessLogController(LogService logs) : LogsController<AccessLog>(logs) { }

[Route("api/logs/operation")]
public sealed class OperationLogController(LogService logs) : LogsController<OperationLog>(logs) { }

[Route("api/logs/exception")]
public sealed class ExceptionLogController(LogService logs) : LogsController<ExceptionLog>(logs) { }

[Route("api/logs/data-change")]
public sealed class DataChangeLogController(LogService logs) : LogsController<DataChangeLog>(logs) { }
