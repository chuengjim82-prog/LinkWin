using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Basc;
using LinkWin.Serv.Base.Basc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Base.Controllers.Basc;

[ApiController]
[Route("api/basc")]
[Authorize(Policy = "LanguageAdmin")]
public class LanguageAdminController(
    ILanguageService languages, ILangAreaService areas, ILangTextAdminService texts) : ControllerBase
{
    [HttpGet("language")]
    public Task<LanguageCatalog> Catalog(CancellationToken ct) => languages.CatalogAsync(ct);

    [HttpGet("lang-text")]
    public Task<PagedResult<LangTextDto>> Texts([FromQuery] TextQuery query, CancellationToken ct) =>
        texts.PageAsync(query, ct);

    [HttpPost("language")]
    public Task<int> CreateLanguage([FromBody] LanguageInput input, CancellationToken ct) =>
        languages.SaveAsync(0, input, ct);

    [HttpPut("language/{id:int:min(1)}")]
    public Task<int> UpdateLanguage(int id, [FromBody] LanguageInput input, CancellationToken ct) =>
        languages.SaveAsync(id, input, ct);

    [HttpDelete("language/{id:int:min(1)}")]
    public Task<int> DeleteLanguage(int id, CancellationToken ct) => languages.SaveAsync(id, null, ct);

    [HttpPost("lang-area")]
    public Task<int> CreateArea([FromBody] LangAreaInput input, CancellationToken ct) =>
        areas.SaveAsync(0, input, ct);

    [HttpPut("lang-area/{id:int:min(1)}")]
    public Task<int> UpdateArea(int id, [FromBody] LangAreaInput input, CancellationToken ct) =>
        areas.SaveAsync(id, input, ct);

    [HttpDelete("lang-area/{id:int:min(1)}")]
    public Task<int> DeleteArea(int id, CancellationToken ct) => areas.SaveAsync(id, null, ct);

    [HttpPost("lang-text")]
    public Task<int> CreateText([FromBody] LangTextInput input, CancellationToken ct) =>
        texts.SaveAsync(0, input, ct);

    [HttpPut("lang-text/{id:int:min(1)}")]
    public Task<int> UpdateText(int id, [FromBody] LangTextInput input, CancellationToken ct) =>
        texts.SaveAsync(id, input, ct);

    [HttpDelete("lang-text/{id:int:min(1)}")]
    public Task<int> DeleteText(int id, CancellationToken ct) => texts.SaveAsync(id, null, ct);
}
