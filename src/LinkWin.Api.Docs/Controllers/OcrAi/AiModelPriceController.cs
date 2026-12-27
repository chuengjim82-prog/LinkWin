using LinkWin.Dtos.Docs.OcrAi;
using LinkWin.Ent.Docs.OcrAi;
using LinkWin.Serv.Docs.OcrAi;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Docs.Controllers.OcrAi;

[Authorize(Policy = "DocsAdmin")]
[ApiController]
[Route("api/ocrai/ai-model-price")]
public sealed class AiModelPriceController(IOcrAiAdminService service) : ControllerBase
{
    [HttpGet]
    public Task<AdminPage<PriceDto>> List([FromQuery] AdminQuery query, CancellationToken ct) => service.Prices(query, ct);

    [HttpGet("models")]
    public Task<List<AiModel>> Models(CancellationToken ct) => service.Options(ct);

    [HttpPost]
    public Task<int> Create(PriceInput input, CancellationToken ct) => service.SavePrice(null, input, ct);

    [HttpPut("{id:int}")]
    public Task<int> Update(int id, PriceInput input, CancellationToken ct) => service.SavePrice(id, input, ct);

    [HttpDelete("{id:int}")]
    public Task<int> Delete(int id, [FromQuery] byte[] version, CancellationToken ct) => service.DeletePrice(id, version, ct);
}
