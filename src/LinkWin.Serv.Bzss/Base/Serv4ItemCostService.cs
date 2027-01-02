using LinkWin.Repository;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Dtos.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class Serv4ItemCostService : IServ4ItemCostService
{
    public async Task<int[]> CreateBatchAsync(Serv4ItemCostBatchCreateDto dto)
    {
        var ids = dto.FeeItemIds;
        if (dto.ServKindId <= 0 || dto.ServItemId < 0 || ids is not { Length: > 0 }
            || ids.Any(id => id <= 0) || ids.Distinct().Count() != ids.Length)
            throw new BusinessException("请选择有效的基础服务和不重复的收支项目");

        var rows = await _repo.InsertBatchAsync(dto.ServKindId, dto.ServItemId, dto.PayType, ids, dto.ServStatusId);
        foreach (var row in rows)
            AuditChanges.Record(null, row);
        return rows.Select(row => row.Id).ToArray();
    }

    private readonly IServ4ItemCostRepository _repo;

    public Serv4ItemCostService(IServ4ItemCostRepository repo)
    {
        _repo = repo;
    }

    public async Task<Serv4ItemCostDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<Serv4ItemCostDto>();
    }

    public async Task<PagedResult<Serv4ItemCostDto>> PageAsync(Serv4ItemCostQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.ServKindId, q.ServItemId, ct);
        return new PagedResult<Serv4ItemCostDto>
        {
            Total = total,
            Items = items.Adapt<List<Serv4ItemCostDto>>()
        };
    }

    public Task<int> CreateAsync(Serv4ItemCostCreateDto dto)
        => _repo.InsertAsync(dto.Adapt<Serv4ItemCost>());

    public async Task UpdateAsync(int id, Serv4ItemCostUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException(MessageKeys.RecordNotFound, ApiCodes.NotFound);
        // 即便未启用审计，也要保留原范围，区分改选费用和仅更新备注、排序。
        var before = e.Adapt<Serv4ItemCost>();
        dto.Adapt(e);
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(int id) => _repo.SoftDeleteAsync(id);
}
