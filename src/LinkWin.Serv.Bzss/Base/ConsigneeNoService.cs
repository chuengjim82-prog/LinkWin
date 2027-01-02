using LinkWin.Repository;
using LinkWin.Core.Localization;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Dtos.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class ConsigneeNoService : IConsigneeNoService
{
    private readonly IConsigneeNoRepository _repo;

    private readonly ILanguageResourceService? _texts;

    private readonly ICustPortRepository? _ports;

    public ConsigneeNoService(IConsigneeNoRepository repo, ILanguageResourceService? texts = null, ICustPortRepository? ports = null)
    {
        _repo = repo;
        _texts = texts;
        _ports = ports;
    }

    private async Task ResolvePorts(List<ConsigneeNoRow> rows, CancellationToken ct)
    {
        if (_texts == null || rows.Count == 0) return;
        var names = await _texts.ResolveDisplayNamesAsync(rows.Select(x => (x.PortTextId ?? 0, x.PortTextCn)), ct);
        foreach (var row in rows)
            if (row.PortTextId is int id && names.TryGetValue(id, out var name)) row.CustPortName = name;
    }

    public async Task<ConsigneeNoDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var row = await _repo.GetWithNamesAsync(id, ct);
        if (row == null) return null;
        await ResolvePorts([row], ct);
        return Map(row);
    }

    public async Task<PagedResult<ConsigneeNoDto>> PageAsync(ConsigneeNoQueryDto q, CancellationToken ct = default)
    {
        var keyword = KeywordQueryExtensions.Normalize(q.Keyword);
        List<int> portIds = keyword != null && _ports != null ? await _ports.FindByNameAsync(keyword, ct) : [];
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, keyword, portIds, ct);
        await ResolvePorts(items, ct);
        var dtos = items.Select(Map).ToList();
        return new PagedResult<ConsigneeNoDto> { Total = total, Items = dtos };
    }

    public Task<int> CreateAsync(ConsigneeNoCreateDto dto)
    {
        var entity = dto.Adapt<ConsigneeNo>();
        ApplyTexts(entity);
        return _repo.InsertAsync(entity);
    }

    public async Task UpdateAsync(int id, ConsigneeNoUpdateDto dto)
    {
        var entity = await _repo.GetAsync(id) ?? throw new BusinessException(MessageKeys.RecordNotFound, ApiCodes.NotFound);
        var before = AuditChanges.CaptureBefore(entity);
        var fileId = entity.FormFileId;
        var fileNameO = entity.FileNameO;
        var fileNameN = entity.FileNameN;
        dto.Adapt(entity);
        entity.Id = id;
        entity.FormFileId = fileId;
        entity.FileNameO = fileNameO;
        entity.FileNameN = fileNameN;
        ApplyTexts(entity);
        await _repo.UpdateAsync(entity, before);
    }

    public Task DeleteAsync(int id) => _repo.SoftDeleteAsync(id);

    public async Task BindFileAsync(int id, ConsigneeFileBindDto dto)
    {
        var entity = await _repo.GetAsync(id) ?? throw new BusinessException(MessageKeys.RecordNotFound, ApiCodes.NotFound);
        var before = AuditChanges.CaptureBefore(entity);
        if (dto.FormFileId <= 0)
        {
            entity.FormFileId = 0;
            entity.FileNameO = null;
            entity.FileNameN = null;
        }
        else
        {
            entity.FormFileId = dto.FormFileId;
            entity.FileNameO = Trim(dto.FileNameO, 100);
            entity.FileNameN = Trim(dto.FileNameN, 255);
        }
        await _repo.UpdateAsync(entity, before);
    }

    private static ConsigneeNoDto Map(ConsigneeNoRow row)
    {
        var dto = row.Entity.Adapt<ConsigneeNoDto>();
        dto.ConsigneeName = row.ConsigneeName;
        dto.CustPortName = row.CustPortName;
        return dto;
    }

    static void ApplyTexts(ConsigneeNo entity)
    {
        entity.AuthzTypes = entity.AuthzTypei switch
        {
            0 => "EXPORT",
            1 => "IMPORT",
            2 => "IMPORT/EXPORT",
            _ => throw new BusinessException("授权类型不正确")
        };
        entity.AuthzExps = entity.AuthzExpi switch
        {
            1 => "Single Time",
            2 => "Multi Time",
            _ => throw new BusinessException("有效次数不正确")
        };
    }

    static string? Trim(string? value, int max)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        var text = value.Trim();
        return text.Length <= max ? text : text[..max];
    }
}
