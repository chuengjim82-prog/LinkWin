using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Jobs;
using LinkWin.Repo.Base.Jobs;
using LinkWin.Repository;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Base.Controllers.Jobs;

[ApiController, Route("api/jobs"), Authorize(Policy = "JobsAdmin")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class BgServiceController(JobRepository db, ICurrentUser user) : ControllerBase
{
    [HttpGet("bg-service")]
    public Task<object> Jobs(string? keyword, int page = 1, int size = 20) =>
        db.Page("jobs", keyword, page, size, HttpContext.RequestAborted);

    [HttpGet("job-run")]
    public Task<object> Runs(string? keyword, int page = 1, int size = 20) =>
        db.Page("runs", keyword, page, size, HttpContext.RequestAborted);

    [HttpGet("order-masar")]
    public Task<object> Masar(string? keyword, int page = 1, int size = 20) =>
        db.Page("masar", keyword, page, size, HttpContext.RequestAborted);

    [HttpPut("bg-service/{id:int}")]
    public Task<bool> Save(int id, JobSettings input) => Update(id, input, false);

    [HttpPost("bg-service/{id:int}/run")]
    public Task<bool> Run(int id, JobSettings input) => Update(id, input, true);

    async Task<bool> Update(int id, JobSettings input, bool now)
    {
        if (input.Version.Length != 8 || input.Seconds is < 1 or > 86400 || input.Batch is < 1 or > 1000 || input.Timeout is < 5 or > 86400)
            throw new BusinessException("请核对执行间隔、批量和超时设置");
        if (!await db.Change(id, input.Version, input.Active, input.Seconds, input.Batch, input.Timeout, now, user, HttpContext.RequestAborted))
            throw new BusinessException("任务状态已变化，请刷新后再试");
        return true;
    }
}
