using LinkWin.Repository;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Dtos.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class ConsigneeNoService : IConsigneeNoService
{
    private readonly IConsigneeNoRepository _repo;

    public ConsigneeNoService(IConsigneeNoRepository repo) => _repo = repo;

    public async Task<ConsigneeNoDto?> GetAsync(long id)
    {
        var entity = await _repo.GetAsync(id);
        if (entity == null) return null;
        var dto = entity.Adapt<ConsigneeNoDto>();
        await FillNamesAsync([dto]);
        return dto;
    }

    public async Task<PagedResult<ConsigneeNoDto>> PageAsync(ConsigneeNoQueryDto q)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword);
        var dtos = items.Adapt<List<ConsigneeNoDto>>();
        await FillNamesAsync(dtos);
        return new PagedResult<ConsigneeNoDto> { Total = total, Items = dtos };
    }

    public Task<long> CreateAsync(ConsigneeNoCreateDto dto)
    {
        var entity = dto.Adapt<ConsigneeNo>();
        ApplyTexts(entity);
        return _repo.InsertAsync(entity);
    }

    public async Task UpdateAsync(long id, ConsigneeNoUpdateDto dto)
    {
        var entity = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", 404);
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

    public Task DeleteAsync(long id) => _repo.SoftDeleteAsync(id);

    public async Task BindFileAsync(long id, ConsigneeFileBindDto dto)
    {
        var entity = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", 404);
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

    async Task FillNamesAsync(List<ConsigneeNoDto> items)
    {
        var consignees = await _repo.ConsigneeNamesAsync(items.Select(x => x.ConsigneeId).Distinct().ToList());
        var ports = await _repo.CustPortNamesAsync(items.Select(x => x.CustPortId).Distinct().ToList());
        foreach (var item in items)
        {
            item.ConsigneeName = consignees.GetValueOrDefault(item.ConsigneeId);
            item.CustPortName = ports.GetValueOrDefault(item.CustPortId);
        }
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
