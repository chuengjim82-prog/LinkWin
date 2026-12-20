using LinkWin.Repository;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Dtos.Bzss.Base;
using Mapster;
using LinkWin.Repo.Bzss.Order;

namespace LinkWin.Serv.Bzss.Base;

public class Serv4ItemStatusService(IServ4ItemStatusRepository repo,
    IServ4ItemRepository services, IDefStatusRepository statuses) : IServ4ItemStatusService
{
    public async Task<Serv4ItemStatusDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<Serv4ItemStatusDto>();
    }

    public async Task<PagedResult<Serv4ItemStatusDto>> PageAsync(Serv4ItemStatusQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await repo.PageAsync(q.Page, q.Size, q.Keyword, q.ServItemId, ct);
        return new PagedResult<Serv4ItemStatusDto>
        {
            Total = total,
            Items = items.Adapt<List<Serv4ItemStatusDto>>()
        };
    }

    public Task<int> CreateAsync(Serv4ItemStatusCreateDto dto) => SaveAsync(null, dto);
    public Task UpdateAsync(int id, Serv4ItemStatusUpdateDto dto) => SaveAsync(id, dto);

    private async Task<int> SaveAsync(int? id, Serv4ItemStatusCreateDto dto)
    {
        var result = await repo.RunAsync(async tx =>
        {
            var item = await services.LockAsync(dto.ServItemId, tx);
            var status = await statuses.LockAsync(dto.DefStatusId, tx);
            var row = id.HasValue
                ? await repo.LockAsync(id.Value, tx) ?? throw new BusinessException("关联不存在", ApiCodes.NotFound)
                : new Serv4ItemStatus();
            var before = id.HasValue ? AuditChanges.CaptureBefore(row) : null;
            if (row.ServItemId != item.Id || row.DefStatusId != status.Id)
            {
                if (!item.IsActived || !status.IsActived)
                    throw new BusinessException("请选择已启用的基础服务和业务状态");
                if (status.StatusLevel != 2 || (status.ServKindId.HasValue && status.ServKindId != item.ServKindId))
                    throw new BusinessException("请选择当前业务类型适用的二级业务状态");
            }
            row.ServItemId = item.Id;
            row.DefStatusId = status.Id;
            row.Remark = dto.Remark?.Trim();
            if (await repo.ExistsAsync(row, tx))
                throw new BusinessException("该基础服务已关联此状态，请选择其他状态");
            await repo.PersistAsync(row, tx);
            return (before, row);
        });
        AuditChanges.Record(result.before, result.row);
        return result.row.Id;
    }

    public async Task DeleteAsync(int id)
    {
        if (await repo.SoftDeleteAsync(id) == 0)
            throw new BusinessException("关联不存在", ApiCodes.NotFound);
    }
}
