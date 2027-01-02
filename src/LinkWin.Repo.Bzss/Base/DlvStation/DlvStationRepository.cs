using System.Text.Json;
using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;
using LinkWin.Repository.Localization;
using Microsoft.Extensions.DependencyInjection;

namespace LinkWin.Repo.Bzss.Base;

public partial class DlvStationRepository(
    [FromKeyedServices(DbKeys.Bzss)] IFreeSql orm, ICurrentUser current)
    : RepositoryBase<DlvStation, int>(orm, current), IDlvStationRepository
{
    public Task<DlvStation?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);

    public async Task<(long total, List<DlvStation> items)> PageAsync(DlvStationQueryDto query,
        CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (query.DlvRouteId is int routeId) select = select.Where(x => x.DlvRouteId == routeId);
        var kw = KeywordQueryExtensions.Normalize(query.Keyword);
        if (kw != null)
        {
            var matches = DataNameStore.Bzss.Matches();
            select = select.Where($"""
                (CHARINDEX(@kw,Remark)>0
                 OR DlvRouteId IN (SELECT Id FROM dbo.tb_Base_DlvRoute
                     WHERE IsDeleted=0 AND (CHARINDEX(@kw,Code)>0 OR {matches}))
                 OR CityStationId IN (SELECT Id FROM dbo.tb_Base_CityStation
                     WHERE IsDeleted=0 AND ({matches} OR CityId IN (
                         SELECT Id FROM LinkWinBase.dbo.tb_Basc_City WHERE IsDeleted=0 AND {matches}))))
                """, new { kw });
        }
        var total = await select.CountAsync(ct);
        var rows = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id)
            .Page(query.Page, query.Size).ToListAsync(ct);
        return (total, rows);
    }

    public Task<List<DlvStationOptionDto>> RoutesAsync(int[]? ids, CancellationToken ct)
    {
        var query = Fsql.Select<DlvRoute>().Where(x => !x.IsDeleted);
        // 选择框只列出启用的路线，历史关联仍按实际名称显示。
        query = ids == null ? query.Where(x => x.IsActived) : query.Where(x => ids.Contains(x.Id));
        return query.OrderBy(x => x.SortIndex).OrderBy(x => x.Id)
            .ToListAsync(x => new DlvStationOptionDto { Id = x.Id, Code = x.Code, NameLtId = x.NameLtId }, ct);
    }

    public Task<List<DlvStationOptionDto>> StationsAsync(int dlvRouteId, CancellationToken ct) =>
        Fsql.Ado.QueryAsync<DlvStationOptionDto>("""
            SELECT s.Id, s.NameLtId, c.NameLtId AS CityNameLtId
            FROM dbo.tb_Base_DlvRoute r
            JOIN LinkWinBase.dbo.tb_Basc_City c ON c.CountryId=r.CountryId AND c.IsDeleted=0
            JOIN dbo.tb_Base_CityStation s ON s.CityId=c.Id AND s.IsDeleted=0 AND s.IsActived=1
            WHERE r.Id=@dlvRouteId AND r.IsDeleted=0 AND r.IsActived=1
            ORDER BY c.Id,s.SortIndex,s.Id
            """, new { dlvRouteId }, ct);

    public Task<List<DlvStationOptionDto>> StationNamesAsync(int[] ids, CancellationToken ct) =>
        Fsql.Ado.QueryAsync<DlvStationOptionDto>("""
            SELECT s.Id, s.NameLtId, c.NameLtId AS CityNameLtId
            FROM dbo.tb_Base_CityStation s
            LEFT JOIN LinkWinBase.dbo.tb_Basc_City c ON c.Id=s.CityId AND c.IsDeleted=0
            WHERE s.IsDeleted=0 AND s.Id IN (SELECT Id FROM OPENJSON(@ids) WITH (Id int '$'))
            """, new { ids = JsonSerializer.Serialize(ids) }, ct);

    public Task<List<DlvStation>> PricingLinksAsync(CancellationToken ct) =>
        Fsql.Select<DlvStation>().Where(d => !d.IsDeleted && d.IsActived)
            .InnerJoin<CityStation>((d, s) => s.Id == d.CityStationId && s.IsActived && !s.IsDeleted)
            .OrderBy(d => d.SortIndex).OrderBy(d => d.Id).ToListAsync(ct);

    public async Task<int> SaveAsync(DlvStation row, DlvStation? before = null)
    {
        using var unit = Fsql.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        var result = await Fsql.Ado.ExecuteScalarAsync(tx, """
            DECLARE @countryId int;
            SELECT @countryId=CountryId FROM dbo.tb_Base_DlvRoute WITH(HOLDLOCK)
            WHERE Id=@DlvRouteId AND IsDeleted=0 AND IsActived=1;
            SELECT CASE WHEN @countryId IS NULL THEN 1
                WHEN NOT EXISTS (
                    SELECT 1 FROM dbo.tb_Base_CityStation s WITH(HOLDLOCK)
                    JOIN LinkWinBase.dbo.tb_Basc_City c WITH(HOLDLOCK) ON c.Id=s.CityId
                    WHERE s.Id=@CityStationId AND s.IsDeleted=0 AND s.IsActived=1
                        AND c.CountryId=@countryId AND c.IsDeleted=0
                ) THEN 2
                WHEN EXISTS (
                    SELECT 1 FROM dbo.tb_Base_DlvStation WITH(UPDLOCK,HOLDLOCK)
                    WHERE DlvRouteId=@DlvRouteId AND CityStationId=@CityStationId AND IsDeleted=0 AND Id<>@Id
                ) THEN 3 ELSE 0 END
            """, new { row.Id, row.DlvRouteId, row.CityStationId });
        switch (result)
        {
            case 1: throw new BusinessException(DlvStationMessages.InvalidRoute);
            case 2: throw new BusinessException(DlvStationMessages.InvalidStation);
            case 3: throw new BusinessException(DlvStationMessages.Duplicate);
        }
        var id = row.Id;
        if (id == 0) id = await InsertEntityAsync(row, unit);
        else await UpdateEntityAsync(row, before, unit);
        unit.Commit();
        return id;
    }

    public Task<int> SoftDeleteAsync(int id) => SoftDeleteByIdAsync(id);
}
