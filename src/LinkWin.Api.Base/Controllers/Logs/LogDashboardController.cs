using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Dtos.Logs;
using LinkWin.Serv.Logs;

namespace LinkWin.Api.Base.Controllers.Logs;

[ApiController, Route("api/logs/dashboard"), Authorize(Policy = "LogsAdmin")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class LogDashboardController(ILogService logs) : ControllerBase
{
    [HttpGet]
    public Task<LogDashboard> Get([FromQuery] DashboardQuery query) => logs.Dashboard(query, HttpContext.RequestAborted);
}
