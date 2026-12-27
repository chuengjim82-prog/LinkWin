using LinkWin.Dtos.Docs.OcrAi;
using LinkWin.Serv.Docs.OcrAi;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Docs.Controllers.OcrAi;

[Authorize(Policy = "DocsAdmin")]
[ApiController]
[Route("api/ocrai/ai-provider")]
public sealed class AiProviderController(IOcrAiAdminService service) : ControllerBase
{
    [HttpGet]
    public Task<AdminPage<ProviderDto>> List([FromQuery] AdminQuery query, CancellationToken ct) => service.Providers(query, ct);

    [HttpPost]
    public Task<int> Create(ProviderInput input, CancellationToken ct) => service.SaveProvider(null, input, ct);

    [HttpPut("{id:int}")]
    public Task<int> Update(int id, ProviderInput input, CancellationToken ct) => service.SaveProvider(id, input, ct);

    [HttpPost("{id:int}/test")]
    public Task<int> Test(int id, CancellationToken ct) => service.TestProvider(id, ct);
}
