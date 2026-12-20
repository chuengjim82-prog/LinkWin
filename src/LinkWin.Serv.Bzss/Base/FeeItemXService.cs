using LinkWin.Repository;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Dtos.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public class FeeItemXService(IFeeItemXRepository repo) : IFeeItemXService
{
    public async Task<FeeItemXDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<FeeItemXDto>();
    }

    public async Task<PagedResult<FeeItemXDto>> PageAsync(FeeItemXQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await repo.PageAsync(q.Page, q.Size, q.Keyword, q.ServKindId, q.ServTypeId, q.ServItemId, ct);
        return new PagedResult<FeeItemXDto>
        {
            Total = total,
            Items = items.Adapt<List<FeeItemXDto>>()
        };
    }

    public async Task<int> CreateAsync(FeeItemXCreateDto dto) => (await SaveAsync(null, dto, [dto.FeeItemId]))[0];
    public Task UpdateAsync(int id, FeeItemXUpdateDto dto) => SaveAsync(id, dto, [dto.FeeItemId]);

    public Task<int[]> CreateBatchAsync(FeeItemXBatchCreateDto dto) =>
        SaveAsync(null, dto.Adapt<FeeItemXCreateDto>(), dto.FeeItemIds);

    private async Task<int[]> SaveAsync(int? id, FeeItemXCreateDto dto, int[] feeIds)
    {
        if (feeIds is not { Length: > 0 } || feeIds.Any(x => x <= 0) || feeIds.Distinct().Count() != feeIds.Length)
            throw new BusinessException("请选择有效且不重复的费用项目");
        var result = await repo.RunAsync(async tx =>
        {
            // 关联表使用 bigint，基础服务主键为 int。0 表示未指定。
            if (dto.ServItemId is < 0 or > int.MaxValue)
                throw new BusinessException("基础服务编号无效");
            var (kind, type, service, fees) = await repo.LockReferencesAsync(
                dto.ServKindId, dto.ServTypeId, (int)dto.ServItemId, feeIds, tx);
            if (kind == null)
                throw new BusinessException("业务类型不存在");
            if (dto.ServTypeId < 0 || (dto.ServTypeId != 0 && type?.ServKindId != kind.Id))
                throw new BusinessException("请选择当前业务类型下的业务子类");
            if (dto.ServItemId != 0 && service?.ServKindId != kind.Id)
                throw new BusinessException("请选择当前业务类型下的基础服务");
            if (fees.Count != feeIds.Length)
                throw new BusinessException("费用项目不存在");
            var row = id.HasValue
                ? await repo.LockAsync(id.Value, tx) ?? throw new BusinessException("关联不存在", ApiCodes.NotFound)
                : new FeeItemX();
            var before = id.HasValue ? AuditChanges.CaptureBefore(row) : null;
            var scopeChanged = row.ServTypeId != dto.ServTypeId || row.ServKindId != kind.Id || row.ServItemId != dto.ServItemId;
            if (scopeChanged && service?.IsActived == false)
                throw new BusinessException("请选择已启用的基础服务");
            if (scopeChanged && (!kind.IsActived || type?.IsActived == false))
                throw new BusinessException("请选择已启用的业务类型和业务子类");
            if (fees.Any(fee => !fee.IsActived && (row.FeeItemId != fee.Id || scopeChanged)))
                throw new BusinessException("请选择已启用的费用项目");
            row.ServKindId = kind.Id;
            row.ServTypeId = dto.ServTypeId;
            row.ServItemId = dto.ServItemId;
            if (await repo.ExistsAsync(row, feeIds, tx))
                throw new BusinessException("当前业务子类和基础服务下已存在所选费用项目，请检查后重试");
            var rows = new List<FeeItemX>();
            foreach (var feeId in feeIds)
            {
                var entry = id.HasValue ? row : new FeeItemX
                {
                    ServKindId = kind.Id, ServTypeId = dto.ServTypeId, ServItemId = dto.ServItemId
                };
                entry.FeeItemId = feeId;
                entry.SortIndex = dto.SortIndex;
                entry.Remark = dto.Remark?.Trim();
                await repo.PersistAsync(entry, tx);
                rows.Add(entry);
            }
            return (before, rows);
        });
        foreach (var row in result.rows)
            AuditChanges.Record(result.before, row);
        return result.rows.Select(row => row.Id).ToArray();
    }

    public async Task DeleteAsync(int id)
    {
        if (await repo.SoftDeleteAsync(id) == 0)
            throw new BusinessException("关联不存在", ApiCodes.NotFound);
    }
}
