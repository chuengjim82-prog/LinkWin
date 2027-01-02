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

public partial class DlvRouteService(IDlvRouteRepository repo, IPodPortRepository ports, ILanguageResourceService texts) : IDlvRouteService
{
    private async Task<List<DlvRouteDto>> ResolveAsync(List<DlvRoute> rows, CancellationToken ct)
    {
        if (rows.Count == 0) return [];
        var items = rows.Adapt<List<DlvRouteDto>>();
        var cities = await ports.CityNameIdsAsync(rows.Select(row => row.DestCityId).Distinct().ToArray(), ct);
        var origins = (await repo.RoutePortsAsync(rows.Select(row => row.PodPortId).Distinct().ToArray(), ct))
            .ToDictionary(x => x.Id);
        var ids = items.Select(item => item.NameLtId).Concat(cities.Values).Concat(origins.Values.Select(x => x.NameLtId));
        var names = await texts.GetListAsync(ids, ct);
        foreach (var item in items)
        {
            item.DisplayName = item.Code;
            if (names.TryGetValue(item.NameLtId, out var route))
            {
                item.Names = route.Values;
                item.DisplayName = route.DisplayName;
            }
            if (origins.TryGetValue(item.PodPortId, out var port))
            {
                item.PodPortCode = port.Code;
                if (names.TryGetValue(port.NameLtId, out var origin)) item.PodPortNames = origin.Values;
            }
            if (cities.TryGetValue(item.DestCityId, out var id) && names.TryGetValue(id, out var city))
                item.DestCityNames = city.Values;
        }
        return items;
    }

    public async Task<List<DlvRoutePortDto>> AvailablePortsAsync(int countryId, CancellationToken ct = default)
    {
        if (countryId <= 0) throw new BusinessException("请选择有效的国家");
        return await DataNames.ResolveAsync(texts, await repo.AvailablePortsAsync(countryId, ct), ct, x => x.Code);
    }

    public async Task<DlvRouteDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var row = await repo.GetAsync(id, ct);
        return row == null ? null : (await ResolveAsync([row], ct))[0];
    }

    public async Task<PagedResult<DlvRouteDto>> PageAsync(DlvRouteQueryDto q, CancellationToken ct = default)
    {
        var (total, rows) = await repo.PageAsync(q.Page, q.Size, q.Keyword, q.CountryId, ct);
        return new() { Total = total, Items = await ResolveAsync(rows, ct) };
    }

    public Task<int> CreateAsync(DlvRouteCreateDto dto) => SaveAsync(null, dto);
    public Task UpdateAsync(int id, DlvRouteUpdateDto dto) => SaveAsync(id, dto);

    private async Task<int> SaveAsync(int? id, DlvRouteCreateDto dto)
    {
        var code = dto.Code.Trim();
        var encoding = CodePagesEncodingProvider.Instance.GetEncoding(936)!;
        var bytes = encoding.GetBytes(code);
        if (bytes.Length > 50 || encoding.GetString(bytes) != code)
            throw new BusinessException("路线编码超过 50 字节或含不支持的字符");
        var name = await DataNameChange.PrepareAsync(texts, dto.Names);
        var result = await texts.InTransactionAsync(async session =>
        {
            var tx = session.Transaction;
            var row = id.HasValue ? await repo.LockAsync(id.Value, tx) : new DlvRoute();
            if (id.HasValue && (row.CountryId != dto.CountryId || (row.IsActived && !dto.IsActived)))
                await repo.CheckStationsAsync(row.Id, tx);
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
