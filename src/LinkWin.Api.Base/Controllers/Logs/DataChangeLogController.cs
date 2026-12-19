using Microsoft.AspNetCore.Mvc;
using LinkWin.Ent.Logs;
using LinkWin.Serv.Logs;

namespace LinkWin.Api.Base.Controllers.Logs;

[Route("api/logs/data-change")]
public sealed class DataChangeLogController(ILogService logs) : LogsController<DataChangeLog>(logs) { }
