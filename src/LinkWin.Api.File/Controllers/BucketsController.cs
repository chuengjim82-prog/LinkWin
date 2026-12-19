using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.File;
using LinkWin.Serv.File;

namespace LinkWin.Api.File.Controllers;

[ApiController]
[Route("api/file/buckets")]
public class BucketsController : ControllerBase
{
    private readonly IBucketService _buckets;

    public BucketsController(IBucketService buckets) => _buckets = buckets;

    [HttpGet]
    public Task<PagedResult<BucketDto>> Page([FromQuery] PagedQuery query) => _buckets.PageAsync(query, HttpContext.RequestAborted);

    [HttpGet("list")]
    public Task<List<BucketDto>> List() => _buckets.ListAsync(HttpContext.RequestAborted);

    [HttpGet("{id:int}")]
    public async Task<BucketDto> Get(int id) =>
        await _buckets.GetAsync(id, HttpContext.RequestAborted) ?? throw new BusinessException("存储桶不存在", ApiCodes.NotFound);

    [HttpPost]
    public Task<int> Create([FromBody] BucketSaveDto dto) => _buckets.CreateAsync(dto);

    [HttpPut("{id:int}")]
    public Task Update(int id, [FromBody] BucketSaveDto dto) => _buckets.UpdateAsync(id, dto);

    [HttpPut("{id:int}/deactivate")]
    public Task Deactivate(int id) => _buckets.DeactivateAsync(id);

    [HttpDelete("{id:int}")]
    public Task SoftDelete(int id) => _buckets.SoftDeleteAsync(id);

    [HttpDelete("{id:int}/purge")]
    public Task Delete(int id) => _buckets.DeleteAsync(id);
}
