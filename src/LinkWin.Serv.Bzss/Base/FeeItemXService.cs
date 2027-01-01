using LinkWin.Repository;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Dtos.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public class FeeItemXService(IFeeItemXRepository repo) : IFeeItemXService
{
    internal static async Task LoadTypesAsync(IFeeItemXRepository repo, IReadOnlyList<FeeItemXDto> rows, CancellationToken ct)
    {
        var ids = rows.Where(x => !x.IsCommon).Select(x => x.Id).ToArray();
        if (ids.Length == 0) return;
        var byId = await repo.TypeIdsAsync(ids, ct);
        foreach (var row in rows)
            if (!row.IsCommon)
                row.ServTypeIds = byId.GetValueOrDefault(row.Id) ?? [];
    }

    public async Task<FeeItemXDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await repo.GetAsync(id, ct);
        if (e == null) return null;
        var item = e.Adapt<FeeItemXDto>();
        await LoadTypesAsync(repo, [item], ct);
        return item;
    }

    public async Task<PagedResult<FeeItemXDto>> PageAsync(FeeItemXQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await repo.PageAsync(q.Page, q.Size, q.Keyword, q.ServKindId, q.ServTypeId, q.ServItemId, ct);
        var rows = items.Adapt<List<FeeItemXDto>>();
        await LoadTypesAsync(repo, rows, ct);
        return new PagedResult<FeeItemXDto>
        {
            Total = total,
            Items = rows
        };
    }

    public async Task<int> CreateAsync(FeeItemXCreateDto dto) => (await SaveAsync(null, dto, [dto.FeeItemId]))[0];
    public Task UpdateAsync(int id, FeeItemXUpdateDto dto) => SaveAsync(id, dto, [dto.FeeItemId]);

    public Task<int[]> CreateBatchAsync(FeeItemXBatchCreateDto dto) =>
        SaveAsync(null, dto.Adapt<FeeItemXCreateDto>(), dto.FeeItemIds, copyFeeSort: true);

    private static byte GetFeeSortIndex(FeeItem fee)
    {
        if (fee.SortIndex is < byte.MinValue or > byte.MaxValue)
            throw new BusinessException($"收支项目 #{fee.Id} 的排序超出范围，请先调整为 0 至 255 的整数");
        return (byte)fee.SortIndex;
    }

    private async Task<int[]> SaveAsync(int? id, FeeItemXCreateDto dto, int[] feeIds, bool copyFeeSort = false)
    {
        if (feeIds is not { Length: > 0 } || feeIds.Any(x => x <= 0) || feeIds.Distinct().Count() != feeIds.Length)
            throw new BusinessException("请选择有效且不重复的收支项目");
        var typeIds = dto.ServTypeIds ?? [];
        if (dto.IsCommon && typeIds.Length > 0)
            throw new BusinessException("通用收支项目无需指定业务子类");
        if (!dto.IsCommon && (typeIds.Length == 0 || typeIds.Any(t => t <= 0) || typeIds.Distinct().Count() != typeIds.Length))
            throw new BusinessException("请选择至少一个有效且不重复的业务子类");
        var result = await repo.RunAsync(async tx =>
        {
            // 关联表使用 bigint，基础服务主键为 int。0 表示未指定。
            if (dto.ServItemId is < 0 or > int.MaxValue)
                throw new BusinessException("基础服务编号无效");
            var (kind, types, service, fees) = await repo.LockReferencesAsync(
                dto.ServKindId, typeIds, (int)dto.ServItemId, feeIds, tx);
            if (kind == null)
                throw new BusinessException("业务类型不存在");
            if (types.Count != typeIds.Length || types.Any(t => t.ServKindId != kind.Id))
                throw new BusinessException("请选择当前业务类型下的业务子类");
            if (dto.ServItemId != 0 && service?.ServKindId != kind.Id)
                throw new BusinessException("请选择当前业务类型下的基础服务");
            if (fees.Count != feeIds.Length)
                throw new BusinessException("收支项目不存在");
            var (existing, previous) = id.HasValue ? await repo.LockAsync(id.Value, tx) : (null, new List<FeeItemXs>());
            if (id.HasValue && existing == null)
                throw new BusinessException("关联不存在", ApiCodes.NotFound);
            var before = existing == null ? null : AuditChanges.CaptureBefore(existing);
            var scopeChanged = existing == null || existing.ServKindId != kind.Id || existing.ServItemId != dto.ServItemId
                || existing.IsCommon != dto.IsCommon || !previous.Select(s => s.ServTypeId).SequenceEqual(typeIds.Order());
            if (scopeChanged && service?.IsActived == false)
                throw new BusinessException("请选择已启用的基础服务");
            if (scopeChanged && (!kind.IsActived || types.Any(t => !t.IsActived)))
                throw new BusinessException("请选择已启用的业务类型和业务子类");
            if (fees.Any(fee => !fee.IsActived && (existing?.FeeItemId != fee.Id || scopeChanged)))
                throw new BusinessException("请选择已启用的收支项目");
            if (await repo.ExistsAsync(kind.Id, feeIds, id ?? 0, tx))
                throw new BusinessException("当前业务类型已关联所选收支项目，请检查后重试");
            var sortByFee = copyFeeSort ? fees.ToDictionary(fee => fee.Id, GetFeeSortIndex) : null;
            var rows = new List<(FeeItemX Entry, Action AuditLinks)>();
            foreach (var feeId in feeIds)
            {
                var entry = existing ?? new FeeItemX();
                entry.ServKindId = kind.Id;
                entry.IsCommon = dto.IsCommon;
                entry.ServItemId = dto.ServItemId;
                entry.FeeItemId = feeId;
                entry.SortIndex = sortByFee?[feeId] ?? dto.SortIndex;
                entry.Remark = dto.Remark?.Trim();
                var audit = await repo.PersistAsync(entry, previous, typeIds, tx);
                rows.Add((entry, audit));
            }
            return (before, rows);
        });
        foreach (var (entry, auditLinks) in result.rows)
        {
            AuditChanges.Record(result.before, entry);
            auditLinks();
        }
        return result.rows.Select(row => row.Entry.Id).ToArray();
    }

    public async Task DeleteAsync(int id)
    {
        if (await repo.SoftDeleteAsync(id) == 0)
            throw new BusinessException("关联不存在", ApiCodes.NotFound);
    }
}
