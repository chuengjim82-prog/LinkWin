using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Serv.Bzss.Base;

namespace LinkWin.Api.Bzss.Controllers.Finis;

[ApiController]
[Route("api/finis/fee-item-x-view")]
[Authorize]
public partial class FeeItemXViewController : ControllerBase
{
    [HttpGet("choices")]
    public Task<PagedResult<FeeItemChoiceDto>> Choices([FromQuery] PagedQuery q) => _svc.ChoicesAsync(q, HttpContext.RequestAborted);

    private readonly IFeeItemXViewService _svc;
    public FeeItemXViewController(IFeeItemXViewService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<FeeItemXViewDto>> Page([FromQuery] FeeItemXQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:int}")]
    public Task<FeeItemXViewDto?> Get(int id) => _svc.GetAsync(id, HttpContext.RequestAborted);
}
