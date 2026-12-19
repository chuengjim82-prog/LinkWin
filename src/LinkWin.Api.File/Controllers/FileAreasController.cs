using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.File;
using LinkWin.Serv.File;

namespace LinkWin.Api.File.Controllers;

[ApiController]
[Route("api/file/areas")]
public class FileAreasController : ControllerBase
{
    private readonly IFileAreaService _areas;

    public FileAreasController(IFileAreaService areas) => _areas = areas;

    [HttpGet]
    public Task<PagedResult<FileAreaDto>> Page([FromQuery] PagedQuery query) => _areas.PageAsync(query, HttpContext.RequestAborted);

    [HttpPost]
    public Task<int> Create([FromBody] FileAreaSaveDto dto) => _areas.CreateAsync(dto);

    [HttpPut("{id:int}")]
    public Task Update(int id, [FromBody] FileAreaSaveDto dto) => _areas.UpdateAsync(id, dto);

    [HttpDelete("{id:int}")]
    public Task SoftDelete(int id) => _areas.SoftDeleteAsync(id);
}
