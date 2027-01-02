using LinkWin.Core.Dtos;
using LinkWin.Dtos.Fmis.Common;
using LinkWin.Serv.Fmis.Fund;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Fmis.Controllers.Fund;

[ApiController, Authorize, Route("api/fund/transfer")]
public sealed class TransferController(IJournalService service) : ControllerBase
{
    [HttpGet]
    public Task<PagedResult<FinanceEntry>> Page(int page = 1, int size = 20, string? keyword = null) =>
        service.PageAsync("Transfer", page, size, keyword, HttpContext.RequestAborted);

    [HttpGet("choices")]
    public Task<List<FinanceEntry>> Choices(CancellationToken ct) => service.ChoicesAsync(ct);

    [HttpPost]
    public Task<int> Create(FinanceCommand command) => service.ExecuteAsync("Transfer", command);
}
