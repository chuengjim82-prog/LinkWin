using LinkWin.Core.Dtos;
using LinkWin.Dtos.Fmis.Common;
using LinkWin.Serv.Fmis.Base;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Fmis.Controllers.Base;

[ApiController, Authorize, Route("api/base/party-info")]
public sealed class PartyInfoController(IFinanceDataService service) : ControllerBase
{
    private const FinanceDataKind Kind = FinanceDataKind.PartyInfo;

    [HttpGet]
    public Task<PagedResult<FinanceDataRow>> Page(int page = 1, int size = 20, string? keyword = null) =>
        service.PageAsync(Kind, page, size, keyword, HttpContext.RequestAborted);

    [HttpGet("choices")]
    public Task<List<FinanceDataRow>> Choices(CancellationToken ct) => service.ChoicesAsync(Kind, ct);

    [HttpPost("sync")]
    public Task Sync() => service.SyncAsync();
}
