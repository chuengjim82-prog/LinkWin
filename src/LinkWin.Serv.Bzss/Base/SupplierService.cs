using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Repository;
using LinkWin.Service.Localization;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class SupplierService(ISupplierRepository repo, ILanguageResourceService texts) : ISupplierService
{
    private async Task<List<SupplierDto>> ResolveAsync(List<Supplier> rows, CancellationToken ct)
    {
        if (rows.Count == 0) return [];
        var links = await repo.TypesAsync(rows.Select(x => x.Id).ToArray(), ct);
        var types = links.ToLookup(x => x.SupplierId, x => x.SuppType);
        var items = await DataNames.ResolveAsync(texts, rows.Adapt<List<SupplierDto>>(), ct, x => x.Code);
        foreach (var item in items) item.SuppTypes = types[item.Id].ToArray();
        return items;
    }

    public async Task<SupplierDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var row = await repo.GetAsync(id, ct);
        return row == null ? null : (await ResolveAsync([row], ct))[0];
    }

    public async Task<PagedResult<SupplierDto>> PageAsync(SupplierQueryDto q, CancellationToken ct = default)
    {
        var (total, rows) = await repo.PageAsync(q.Page, q.Size, q.Keyword, q.Ids, q.SuppType?.Trim(), ct);
        return new() { Total = total, Items = await ResolveAsync(rows, ct) };
    }

    public Task<int> CreateAsync(SupplierCreateDto dto) => SaveAsync(null, dto);
    public Task UpdateAsync(int id, SupplierUpdateDto dto) => SaveAsync(id, dto);

    private async Task<int> SaveAsync(int? id, SupplierCreateDto dto)
    {
        var name = await DataNameChange.PrepareAsync(texts, dto.Names);
        if (dto.SuppTypes is not { Length: > 0 } || dto.SuppTypes.Any(string.IsNullOrWhiteSpace))
            throw new BusinessException("请选择供应商类别");
        var types = dto.SuppTypes.Select(x => x.Trim()).Distinct(StringComparer.OrdinalIgnoreCase).ToArray();
        var result = await texts.InTransactionAsync(async session =>
        {
            var tx = session.Transaction;
            var row = await repo.PrepareAsync(id, tx);
            var before = id.HasValue ? AuditChanges.CaptureBefore(row) : null;
            dto.Adapt(row);
            var area = await repo.NameAreaAsync(tx, row);
            await name.SaveRowAsync(session, area, row, "供应商", row.SortIndex ?? 0,
                () => repo.InsertAsync(row, tx), appendId: true);
            if (id.HasValue) await repo.SaveAsync(row, tx);
            await repo.ReplaceTypesAsync(row.Id, types, tx);
            return (before, row);
        });
        AuditChanges.Record(result.before, result.row);
        return result.row.Id;
    }

    public async Task DeleteAsync(int id)
    {
        var audit = await texts.InTransactionAsync(session => repo.DeleteNamedAsync(id, session));
        audit();
    }
}
