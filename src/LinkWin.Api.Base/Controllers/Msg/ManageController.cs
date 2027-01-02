using LinkWin.Core.Dtos;
using LinkWin.Repo.Base.Msg;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Base.Controllers.Msg;

[ApiController, Route("api/msg/manage"), Authorize(Policy = "MessageAdmin")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class ManageController(IMessageRepository db) : ControllerBase
{
    static int Skip(int page, int size) => page is >= 1 and <= 1000000 && size is >= 1 and <= 100
        ? (page - 1) * size : throw new BusinessException("分页参数无效");

    static object PageResult(List<Dictionary<string, object?>> items)
    {
        var total = items.FirstOrDefault()?["total"] ?? 0;
        foreach (var row in items) row.Remove("total");
        return new { items, total };
    }

    [HttpGet]
    public async Task<object> History(int? appsId, int? kind, int? priority, string? keyword, string? receiver,
        DateTimeOffset? start, DateTimeOffset? end, int page = 1, int size = 20)
    {
        if (start >= end || appsId < 0 || kind is < 1 or > 5 || priority is < 1 or > 3 ||
            keyword?.Length > 200 || receiver?.Length > 100) throw new BusinessException("消息筛选条件无效");
        return PageResult(await db.History(appsId, kind, priority, keyword?.Trim() ?? "", receiver?.Trim() ?? "",
            start?.UtcDateTime, end?.UtcDateTime, Skip(page, size), size, HttpContext.RequestAborted));
    }

    [HttpGet("{id:int}/receivers")]
    public async Task<object> Receivers(int id, int page = 1, int size = 20) =>
        PageResult(await db.Receivers(id, Skip(page, size), size, HttpContext.RequestAborted));

    [HttpGet("apps")]
    public Task<List<Dictionary<string, object?>>> Apps() => db.Choices("apps", 0, "", HttpContext.RequestAborted);

    [HttpGet("targets")]
    public Task<List<Dictionary<string, object?>>> Targets(string kind, int appsId, string? keyword)
    {
        if (kind is not ("users" or "roles" or "departments") || appsId < 0 || keyword?.Length > 100)
            throw new BusinessException("接收范围无效");
        return db.Choices(kind, appsId, keyword?.Trim() ?? "", HttpContext.RequestAborted);
    }
}
