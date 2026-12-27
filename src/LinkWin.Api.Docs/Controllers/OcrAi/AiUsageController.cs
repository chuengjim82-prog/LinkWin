using LinkWin.Dtos.Docs.OcrAi;
using LinkWin.Ent.Docs.OcrAi;
using LinkWin.Serv.Docs.OcrAi;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Docs.Controllers.OcrAi;

[Authorize(Policy = "DocsAdmin")]
[ApiController]
[Route("api/ocrai/ai-usage")]
public sealed class AiUsageController(IOcrAiAdminService service) : ControllerBase
{
    [HttpGet]
    public Task<AdminPage<AiUsage>> List([FromQuery] AdminQuery query, CancellationToken ct) => service.Calls(query, ct);

    [HttpGet("summary")]
    public Task<List<UsageSummary>> Summary([FromQuery] AdminQuery query, CancellationToken ct) => service.Summary(query, ct);
}
