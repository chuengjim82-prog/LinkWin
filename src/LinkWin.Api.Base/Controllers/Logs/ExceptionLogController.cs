using Microsoft.AspNetCore.Mvc;
using LinkWin.Ent.Logs;
using LinkWin.Serv.Logs;

namespace LinkWin.Api.Base.Controllers.Logs;

[Route("api/logs/exception")]
public sealed class ExceptionLogController(ILogService logs) : LogsController<ExceptionLog>(logs) { }
