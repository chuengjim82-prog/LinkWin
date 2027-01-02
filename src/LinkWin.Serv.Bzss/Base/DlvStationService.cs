using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class DlvStationService(IDlvStationRepository repo, ILanguageResourceService texts) : IDlvStationService
{
    private async Task<List<DlvStationDto>> ResolveAsync(List<DlvStation> rows, CancellationToken ct)
    {
        if (rows.Count == 0) return [];
        var routes = await repo.RoutesAsync(rows.Select(x => x.DlvRouteId).Distinct().ToArray(), ct);
        var stations = await repo.StationNamesAsync(rows.Select(x => x.CityStationId).Distinct().ToArray(), ct);
        await ResolveOptionsAsync([.. routes, .. stations], ct);
        var byRoute = routes.ToDictionary(x => x.Id);
        var byStation = stations.ToDictionary(x => x.Id);
        var items = rows.Adapt<List<DlvStationDto>>();
        foreach (var item in items)
        {
            item.Route = byRoute.GetValueOrDefault(item.DlvRouteId);
            item.Station = byStation.GetValueOrDefault(item.CityStationId);
        }
        return items;
    }

    private async Task<List<DlvStationOptionDto>> ResolveOptionsAsync(List<DlvStationOptionDto> options, CancellationToken ct)
    {
        if (options.Count == 0) return options;
        var ids = options.Select(x => x.NameLtId).Concat(options.Select(x => x.CityNameLtId).OfType<int>());
        var names = await texts.GetListAsync(ids.Distinct(), ct);
        foreach (var option in options)
        {
            if (names.TryGetValue(option.NameLtId, out var name))
            {
                option.Names = name.Values;
                option.DisplayName = name.DisplayName;
            }
            else option.DisplayName = option.Code ?? $"#{option.Id}";
            if (option.CityNameLtId is int id && names.TryGetValue(id, out var city))
                option.CityNames = city.Values;
        }
        return options;
    }

    public async Task<List<DlvStationOptionDto>> RoutesAsync(CancellationToken ct = default) =>
        await ResolveOptionsAsync(await repo.RoutesAsync(null, ct), ct);

    public async Task<List<DlvStationOptionDto>> StationsAsync(int dlvRouteId, CancellationToken ct = default)
    {
        if (dlvRouteId <= 0) throw new BusinessException(DlvStationMessages.InvalidRoute);
        return await ResolveOptionsAsync(await repo.StationsAsync(dlvRouteId, ct), ct);
    }

    public async Task<DlvStationDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var row = await repo.GetAsync(id, ct);
        return row == null ? null : (await ResolveAsync([row], ct))[0];
    }

    public async Task<PagedResult<DlvStationDto>> PageAsync(DlvStationQueryDto q, CancellationToken ct = default)
    {
        var (total, rows) = await repo.PageAsync(q, ct);
        return new() { Total = total, Items = await ResolveAsync(rows, ct) };
    }

    public async Task<List<DlvPriceOptionDto>> PricingOptionsAsync(CancellationToken ct)
    {
        var routes = await repo.RoutesAsync(null, ct);
        var links = await repo.PricingLinksAsync(ct);
        var ids = links.Select(x => x.CityStationId).Distinct().ToArray();
        List<DlvStationOptionDto> stations = ids.Length == 0 ? [] : await repo.StationNamesAsync(ids, ct);
        await ResolveOptionsAsync([.. routes, .. stations], ct);
        var byRoute = links.Join(stations, x => x.CityStationId, s => s.Id,
            (x, s) => (x.DlvRouteId, Station: s)).ToLookup(x => x.DlvRouteId, x => x.Station);
        return routes.Select(r => new DlvPriceOptionDto(r, byRoute[r.Id].ToList())).ToList();
    }

    public Task<int> CreateAsync(DlvStationCreateDto dto) => repo.SaveAsync(dto.Adapt<DlvStation>());

    public async Task UpdateAsync(int id, DlvStationUpdateDto dto)
    {
        var before = await repo.GetAsync(id) ?? throw new BusinessException(MessageKeys.RecordNotFound, ApiCodes.NotFound);
        var row = before.Adapt<DlvStation>();
        dto.Adapt(row);
        await repo.SaveAsync(row, before);
    }

    public async Task DeleteAsync(int id)
    {
        if (await repo.SoftDeleteAsync(id) == 0) throw new BusinessException(MessageKeys.RecordNotFound, ApiCodes.NotFound);
    }
}
