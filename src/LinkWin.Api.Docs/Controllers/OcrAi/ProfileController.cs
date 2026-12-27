using LinkWin.Dtos.Docs.OcrAi;
using LinkWin.Ent.Docs.OcrAi;
using LinkWin.Serv.Docs.OcrAi;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Docs.Controllers.OcrAi;

[Authorize(Policy = "DocsAdmin")]
[ApiController]
[Route("api/ocrai/profile")]
public sealed class ProfileController(ProfileService service, IOcrAiAdminService admin) : ControllerBase
{
    [HttpGet]
    public Task<AdminPage<ProfileDto>> List([FromQuery] AdminQuery query,CancellationToken ct) => service.List(query,ct);
    [HttpGet("models")]
    public Task<List<AiModel>> Models(CancellationToken ct) => admin.Options(ct);
    [HttpPost]
    public Task<int> Create(ProfileDto input,CancellationToken ct) => service.Publish(null,input,ct);
    [HttpPut("{id:int}")]
    public Task<int> Update(int id,ProfileDto input,CancellationToken ct) => service.Publish(id,input,ct);
}
