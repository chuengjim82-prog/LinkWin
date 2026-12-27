using LinkWin.Dtos.Docs.OcrAi;
using LinkWin.Ent.Docs.OcrAi;
using LinkWin.Serv.Docs.OcrAi;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Docs.Controllers.OcrAi;

[Authorize(Policy = "DocsAdmin")]
[ApiController]
[Route("api/ocrai/recognition")]
public sealed class RecognitionController(IOcrAiAdminService service) : ControllerBase
{
    [HttpGet]
    public Task<AdminPage<RecognitionAdminDto>> List([FromQuery] AdminQuery query, CancellationToken ct) => service.Records(query, ct);

    [HttpGet("{id:int}")]
    public Task<RecognitionAdminDto?> Detail(int id, CancellationToken ct) => service.Detail(id, ct);
}
