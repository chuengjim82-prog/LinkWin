using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Api.Base.Filters;
using LinkWin.Serv.Base.Abstractions;
using LinkWin.Dtos.Base;
using LinkWin.Dtos.Base.Bass;
using LinkWin.Serv.Base.Bass;

namespace LinkWin.Api.Base.Controllers.Bass;

[ApiController]
[Route("api/bass/companies")]
[Authorize]
public partial class CompaniesController : ControllerBase
{
    private readonly ICompanyService _svc;
    public CompaniesController(ICompanyService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<CompanyDto>> Page([FromQuery] CompanyQueryDto q) => _svc.PageAsync(q);

    [HttpGet("{id:long}")]
    public Task<CompanyDto?> Get(long id) => _svc.GetAsync(id);

    [HttpPost]
    public Task<long> Create([FromBody] CompanyCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:long}")]
    public Task Update(long id, [FromBody] CompanyUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:long}")]
    public Task Delete(long id) => _svc.DeleteAsync(id);
}
