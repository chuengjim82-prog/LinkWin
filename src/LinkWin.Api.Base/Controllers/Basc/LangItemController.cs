using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Basc;
using LinkWin.Serv.Base.Basc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Base.Controllers.Basc;

[ApiController]
[Route("api/basc/lang-item")]
[Authorize(Policy = "LanguageAdmin")]
public class LangItemController(ILangItemService items) : ControllerBase
{
    [HttpGet("health")]
    [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
    public Task<List<LanguageIssueDto>> Check(CancellationToken ct) => items.CheckAsync(ct);

    [HttpPut("missing")]
    public Task<int> SaveMissing([FromServices] ILangTextService translations,
        [FromBody] List<MissingTranslationInput> rows, CancellationToken ct) => translations.SaveMissingAsync(rows, ct);

    [HttpGet]
    public Task<PagedResult<LangItemDto>> Page([FromQuery] LangItemQuery query, CancellationToken ct) =>
        items.PageAsync(query, ct);

    [HttpPost]
    public Task<int> Create([FromBody] LangItemInput input, CancellationToken ct) =>
        items.SaveAsync(0, input, ct);

    [HttpPut("{id:int:min(1)}")]
    public Task<int> Update(int id, [FromBody] LangItemInput input, CancellationToken ct) =>
        items.SaveAsync(id, input, ct);

    [HttpDelete("{id:int:min(1)}")]
    public Task<int> Delete(int id, CancellationToken ct) => items.SaveAsync(id, null, ct);
}
