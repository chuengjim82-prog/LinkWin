using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Basc;
using LinkWin.Serv.Base.Basc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Base.Controllers.Basc;

[ApiController]
[Route("api/basc")]
[Authorize(Policy = "LanguageAdmin")]
public class LanguageAdminController(ILanguageAdminService service) : ControllerBase
{
    [HttpGet("language-catalog")]
    public Task<LanguageCatalog> Catalog(CancellationToken ct) => service.CatalogAsync(ct);

    [HttpGet("lang-texts")]
    public Task<PagedResult<LangTextDto>> Texts([FromQuery] TextQuery query, CancellationToken ct) =>
        service.TextsAsync(query, ct);

    [HttpPost("languages")]
    public Task<long> CreateLanguage([FromBody] LanguageInput input, CancellationToken ct) =>
        service.LanguageAsync(0, input, ct);

    [HttpPut("languages/{id:long:min(1)}")]
    public Task<long> UpdateLanguage(long id, [FromBody] LanguageInput input, CancellationToken ct) =>
        service.LanguageAsync(id, input, ct);

    [HttpDelete("languages/{id:long:min(1)}")]
    public Task<long> DeleteLanguage(long id, CancellationToken ct) => service.LanguageAsync(id, null, ct);

    [HttpPost("lang-areas")]
    public Task<long> CreateArea([FromBody] LangAreaInput input, CancellationToken ct) =>
        service.AreaAsync(0, input, ct);

    [HttpPut("lang-areas/{id:long:min(1)}")]
    public Task<long> UpdateArea(long id, [FromBody] LangAreaInput input, CancellationToken ct) =>
        service.AreaAsync(id, input, ct);

    [HttpDelete("lang-areas/{id:long:min(1)}")]
    public Task<long> DeleteArea(long id, CancellationToken ct) => service.AreaAsync(id, null, ct);

    [HttpPost("lang-texts")]
    public Task<long> CreateText([FromBody] LangTextInput input, CancellationToken ct) =>
        service.TextAsync(0, input, ct);

    [HttpPut("lang-texts/{id:long:min(1)}")]
    public Task<long> UpdateText(long id, [FromBody] LangTextInput input, CancellationToken ct) =>
        service.TextAsync(id, input, ct);

    [HttpDelete("lang-texts/{id:long:min(1)}")]
    public Task<long> DeleteText(long id, CancellationToken ct) => service.TextAsync(id, null, ct);
}
