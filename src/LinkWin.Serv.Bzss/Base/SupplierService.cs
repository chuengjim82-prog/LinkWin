using LinkWin.Repository;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Dtos.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class SupplierService : ISupplierService
{
    private readonly ISupplierRepository _repo;

    public SupplierService(ISupplierRepository repo)
    {
        _repo = repo;
    }

    public async Task<SupplierDto?> GetAsync(long id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<SupplierDto>();
    }

    public async Task<PagedResult<SupplierDto>> PageAsync(SupplierQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.Ids, q.SuppType?.Trim(), ct);
        return new PagedResult<SupplierDto>
        {
            Total = total,
            Items = items.Adapt<List<SupplierDto>>()
        };
    }

    public Task<long> CreateAsync(SupplierCreateDto dto)
        => _repo.InsertAsync(dto.Adapt<Supplier>());

    public async Task UpdateAsync(long id, SupplierUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", ApiCodes.NotFound);
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(long id) => _repo.SoftDeleteAsync(id);
}
