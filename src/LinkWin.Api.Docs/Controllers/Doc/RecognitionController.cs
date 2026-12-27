using LinkWin.Dtos.Docs.Doc;
using LinkWin.Serv.Docs.Doc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Docs.Controllers.Doc;

[Authorize]
[ApiController]
[Route("api/doc/recognition")]
public sealed class RecognitionController(IRecognitionService service) : ControllerBase
{
    [HttpGet("profiles")]
    public Task<object> Profiles([FromServices] LinkWin.Serv.Docs.OcrAi.ProfileService profiles, int businessId, int attachmentId, int formFileId, CancellationToken ct)
        => profiles.Options(businessId,attachmentId,formFileId,ct);

    [HttpPost]
    public Task<int> Create(RecognitionCreateDto input, CancellationToken ct) => service.CreateAsync(input, ct);

    [HttpGet("{id:int}")]
    public Task<RecognitionDto> Get(int id, CancellationToken ct) => service.GetAsync(id, ct);

    [HttpGet("latest")]
    public Task<RecognitionDto> Latest(string sourceType, int businessId, int attachmentId, CancellationToken ct, [FromQuery] int? successFileId = null) =>
        service.LatestAsync(sourceType, businessId, attachmentId, ct, successFileId);

    [HttpPost("{id:int}/apply")]
    public Task<int> Apply(int id, ApplyRecognition input, CancellationToken ct) => service.ApplyAsync(id, input, ct);

    [HttpPost("{id:int}/retry")]
    public Task<int> Retry(int id, [FromQuery] Guid requestId, CancellationToken ct) => service.RetryAsync(id, requestId, ct);
}
