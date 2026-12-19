using Microsoft.AspNetCore.Mvc;
using LinkWin.Ent.Logs;
using LinkWin.Serv.Logs;

namespace LinkWin.Api.Base.Controllers.Logs;

[Route("api/logs/access")]
public sealed class AccessLogController(ILogService logs) : LogsController<AccessLog>(logs) { }
