using Microsoft.AspNetCore.Mvc;
using LinkWin.Ent.Logs;
using LinkWin.Serv.Logs;

namespace LinkWin.Api.Base.Controllers.Logs;

[Route("api/logs/operation")]
public sealed class OperationLogController(ILogService logs) : LogsController<OperationLog>(logs) { }
