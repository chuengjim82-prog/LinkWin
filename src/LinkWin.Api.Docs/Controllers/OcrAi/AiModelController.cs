using LinkWin.Dtos.Docs.OcrAi;
using LinkWin.Ent.Docs.OcrAi;
using LinkWin.Serv.Docs.OcrAi;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Docs.Controllers.OcrAi;

[Authorize(Policy = "DocsAdmin")]
[ApiController]
[Route("api/ocrai/ai-model")]
public sealed class AiModelController(IOcrAiAdminService service) : ControllerBase
{
    [HttpGet]
    public Task<AdminPage<AiModel>> List([FromQuery] AdminQuery query, CancellationToken ct) => service.Models(query, ct);

    [HttpGet("providers")]
    public Task<List<ProviderDto>> Providers(CancellationToken ct) => service.ProviderOptions(ct);

    [HttpPost]
    public Task<int> Create(ModelInput input, CancellationToken ct) => service.SaveModel(null, input, ct);

    [HttpPut("{id:int}")]
    public Task<int> Update(int id, ModelInput input, CancellationToken ct) => service.SaveModel(id, input, ct);
}
