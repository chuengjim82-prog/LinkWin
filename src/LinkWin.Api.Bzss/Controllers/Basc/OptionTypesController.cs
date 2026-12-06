using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Api.Bzss.Filters;
using LinkWin.Serv.Base.Abstractions;
using LinkWin.Dtos.Base;
using LinkWin.Dtos.Bzss.Basc;
using LinkWin.Serv.Bzss.Basc;

namespace LinkWin.Api.Bzss.Controllers.Basc;

[ApiController]
[Route("api/basc/option-types")]
[Authorize]
public partial class OptionTypesController : ControllerBase
{
    private readonly IOptionTypeService _svc;
    public OptionTypesController(IOptionTypeService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<OptionTypeDto>> Page([FromQuery] OptionTypeQueryDto q) => _svc.PageAsync(q);

    [HttpGet("{id:long}")]
    public Task<OptionTypeDto?> Get(long id) => _svc.GetAsync(id);

    [HttpPost]
    public Task<long> Create([FromBody] OptionTypeCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:long}")]
    public Task Update(long id, [FromBody] OptionTypeUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:long}")]
    public Task Delete(long id) => _svc.DeleteAsync(id);
}
