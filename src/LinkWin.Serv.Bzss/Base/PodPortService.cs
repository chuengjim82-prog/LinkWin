using System.Text;
using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Repository;
using LinkWin.Service.Localization;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class PodPortService(IPodPortRepository repo, ILanguageResourceService texts) : IPodPortService
{
    private async Task<List<PodPortDto>> ResolveAsync(List<PodPort> rows, CancellationToken ct)
    {
        if (rows.Count == 0) return [];
        var items = rows.Adapt<List<PodPortDto>>();
        var cities = await repo.CityNameIdsAsync(rows.Select(row => row.CityId).Distinct().ToArray(), ct);
        var names = await texts.GetListAsync(items.Select(item => item.NameLtId).Concat(cities.Values), ct);
        foreach (var item in items)
        {
            item.DisplayName = item.Code;
            if (names.TryGetValue(item.NameLtId, out var port))
            {
                item.Names = port.Values;
                item.DisplayName = port.DisplayName;
            }
            if (cities.TryGetValue(item.CityId, out var id) && names.TryGetValue(id, out var city))
                item.CityNames = city.Values;
        }
        return items;
    }

    public async Task<PodPortDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var row = await repo.GetAsync(id, ct);
        return row == null ? null : (await ResolveAsync([row], ct))[0];
    }

    public async Task<PagedResult<PodPortDto>> PageAsync(PodPortQueryDto q, CancellationToken ct = default)
    {
        var (total, rows) = await repo.PageAsync(q.Page, q.Size, q.Keyword, q.CountryId, ct);
        return new() { Total = total, Items = await ResolveAsync(rows, ct) };
    }

    public Task<int> CreateAsync(PodPortCreateDto dto) => SaveAsync(null, dto);
    public Task UpdateAsync(int id, PodPortUpdateDto dto) => SaveAsync(id, dto);

    // 仅检查 Chinese_PRC_CI_AS 的 varchar 列，其他语言译文仍保留 Unicode。
    private static bool Fits(string? value, int limit)
    {
        if (value == null) return true;
        var encoding = CodePagesEncodingProvider.Instance.GetEncoding(936)!;
        var bytes = encoding.GetBytes(value);
        return bytes.Length <= limit && encoding.GetString(bytes) == value;
    }

    private async Task<int> SaveAsync(int? id, PodPortCreateDto dto)
    {
        var code = dto.Code.Trim();
        if (!Fits(code, 50)) throw new BusinessException("港口编码超过 50 字节或含不支持的字符");
        if (!Fits(dto.Phone, 50)) throw new BusinessException("联系电话超过 50 字节或含不支持的字符");
        var name = await DataNameChange.PrepareAsync(texts, dto.Names);
        var result = await texts.InTransactionAsync(async session =>
        {
            var tx = session.Transaction;
            var row = id.HasValue ? await repo.LockAsync(id.Value, tx) : new PodPort();
            var before = id.HasValue ? AuditChanges.CaptureBefore(row) : null;
            dto.Adapt(row);
            row.Code = code;
            await repo.ValidateReferencesAsync(row, tx);
            var area = await repo.NameAreaAsync(tx, row);
            await name.SaveRowAsync(session, area, row, row.Code, row.SortIndex,
                () => repo.InsertAsync(row, tx));
            if (id.HasValue) await repo.SaveAsync(row, tx);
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
