using LinkWin.Core.Dtos;
using LinkWin.Dtos.Fmis.Common;
using LinkWin.Serv.Fmis.Base;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Fmis.Controllers.Base;

[ApiController, Authorize, Route("api/base/party-relation")]
public sealed class PartyRelationController(IFinanceDataService service) : ControllerBase
{
    private const FinanceDataKind Kind = FinanceDataKind.PartyRelation;

    [HttpGet]
    public Task<PagedResult<FinanceDataRow>> Page(int page = 1, int size = 20, string? keyword = null) =>
        service.PageAsync(Kind, page, size, keyword, HttpContext.RequestAborted);

    [HttpGet("choices")]
    public Task<List<FinanceDataRow>> Choices(CancellationToken ct) => service.ChoicesAsync(Kind, ct);

    [HttpPost]
    public Task<int> Create(FinanceDataRow row)
    {
        row.Id = 0;
        return service.SaveAsync(Kind, row);
    }

    [HttpPut("{id:int:min(1)}")]
    public Task<int> Edit(int id, FinanceDataRow row)
    {
        row.Id = id;
        return service.SaveAsync(Kind, row);
    }
}
