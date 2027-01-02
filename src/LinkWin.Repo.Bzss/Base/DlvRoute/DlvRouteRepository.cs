using System.Data.Common;
using LinkWin.Dtos.Bzss.Base;
using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Repository.Localization;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial class DlvRouteRepository : DataNameRepository<DlvRoute>, IDlvRouteRepository
{
    public DlvRouteRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser, DataNameStore.Bzss, "Base.DlvRoute", "派送路线") { }

    public Task<DlvRoute?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);

    protected override Task ValidateDeleteAsync(DlvRoute row, DbTransaction tx) => CheckStationsAsync(row.Id, tx);

    public async Task CheckStationsAsync(int id, DbTransaction tx)
    {
        var used = await Fsql.Ado.ExecuteScalarAsync(tx, """
            IF OBJECT_ID(N'dbo.tb_Base_DlvStation', N'U') IS NOT NULL
                SELECT TOP (1) 1 FROM dbo.tb_Base_DlvStation WITH (HOLDLOCK)
                WHERE DlvRouteId=@id AND IsDeleted=0
            """, new { id });
        if (used is 1) throw new BusinessException(DlvStationMessages.RouteInUse);
    }

    // 编辑选项只返回启用港口，历史路线仍能回显已停用的港口。
    public Task<List<DlvRoutePortDto>> AvailablePortsAsync(int countryId, CancellationToken ct) =>
        PortNamesAsync(Fsql.Select<PodPort>().Where(x => !x.IsDeleted && x.IsActived && x.CountryId == countryId)
            .OrderBy(x => x.SortIndex).OrderBy(x => x.Id), ct);

    public Task<List<DlvRoutePortDto>> RoutePortsAsync(int[] ids, CancellationToken ct) =>
        PortNamesAsync(Fsql.Select<PodPort>().Where(x => ids.Contains(x.Id) && !x.IsDeleted), ct);

    private static Task<List<DlvRoutePortDto>> PortNamesAsync(ISelect<PodPort> ports, CancellationToken ct) =>
        ports.ToListAsync(x => new DlvRoutePortDto { Id = x.Id, Code = x.Code, NameLtId = x.NameLtId }, ct);

    public async Task ValidateReferencesAsync(DlvRoute row, DbTransaction tx)
    {
        var result = await Fsql.Ado.ExecuteScalarAsync(tx, """
            SELECT CASE WHEN EXISTS (
                SELECT 1 FROM dbo.tb_Base_DlvRoute WITH(UPDLOCK,HOLDLOCK)
                WHERE IsDeleted=0 AND Id<>@Id AND UPPER(LTRIM(RTRIM(Code)))=UPPER(@Code)
            ) THEN 3 WHEN NOT EXISTS (
                SELECT 1 FROM LinkWinBase.dbo.tb_Basc_Country WITH(HOLDLOCK) WHERE Id=@CountryId AND IsDeleted=0
            ) THEN 1 WHEN NOT EXISTS (
                SELECT 1 FROM LinkWinBase.dbo.tb_Basc_City WITH(HOLDLOCK)
                WHERE Id=@DestCityId AND CountryId=@CountryId AND IsDeleted=0
            ) THEN 2 WHEN NOT EXISTS (
                SELECT 1 FROM dbo.tb_Base_PodPort WITH(HOLDLOCK)
                WHERE Id=@PodPortId AND CountryId=@CountryId AND IsDeleted=0 AND IsActived=1
            ) THEN 4 ELSE 0 END
            """, new { row.Id, row.Code, row.CountryId, row.DestCityId, row.PodPortId });
        switch (result)
        {
            case 3: throw new BusinessException("路线编码已存在，请使用其他编码");
            case 1: throw new BusinessException("请选择有效的国家");
            case 2: throw new BusinessException("请选择该国家下的有效目的城市");
            case 4: throw new BusinessException("请选择该国家下已启用的卸货港口");
        }
    }

    public async Task<(long total, List<DlvRoute> items)> PageAsync(int page, int size, string? keyword,
        int? countryId, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (countryId is int id)
            select = select.Where(x => x.CountryId == id);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            var matches = DataNameStore.Bzss.Matches();
            select = select.Where($"""
                (CHARINDEX(@kw,Code)>0 OR CHARINDEX(@kw,Remark)>0 OR {matches}
                 OR PodPortId IN (SELECT Id FROM dbo.tb_Base_PodPort
                     WHERE IsDeleted=0 AND (CHARINDEX(@kw,Code)>0 OR {matches}))
                 OR DestCityId IN (SELECT Id FROM LinkWinBase.dbo.tb_Basc_City
                     WHERE IsDeleted=0 AND {matches}))
                """, new { kw });
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}
