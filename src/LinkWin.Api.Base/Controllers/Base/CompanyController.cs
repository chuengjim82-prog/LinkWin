using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Base;
using LinkWin.Serv.Base.Base;

namespace LinkWin.Api.Base.Controllers.Base;

[ApiController]
[Route("api/base/company")]
[Authorize]
public partial class CompanyController : ControllerBase
{
    private readonly ICompanyService _svc;
    public CompanyController(ICompanyService svc) => _svc = svc;

    [HttpGet]
    public Task<PagedResult<CompanyDto>> Page([FromQuery] CompanyQueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);

    [HttpGet("{id:long}")]
    public Task<CompanyDto?> Get(long id) => _svc.GetAsync(id, HttpContext.RequestAborted);

    [HttpPost]
    public Task<long> Create([FromBody] CompanyCreateDto dto) => _svc.CreateAsync(dto);

    [HttpPut("{id:long}")]
    public Task Update(long id, [FromBody] CompanyUpdateDto dto) => _svc.UpdateAsync(id, dto);

    [HttpDelete("{id:long}")]
    public Task Delete(long id) => _svc.DeleteAsync(id);
}
