using System.Data.Common;
using LinkWin.Core.Dtos;
using LinkWin.Repository.Localization;
using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Basc;

public partial class CityRepository : DataNameRepository<City>, ICityRepository
{
    public CityRepository(
        [FromKeyedServices(DbKeys.Base)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser, DataNameStore.Public, "Basc.City", "城市") { }

    public Task<City?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);

    public async Task CheckDeliveryRoutesAsync(int id, DbTransaction tx)
    {
        var used = await Fsql.Ado.ExecuteScalarAsync(tx, """
            DECLARE @found int=0;
            IF OBJECT_ID(N'LinkWinBzss.dbo.tb_Base_DlvRoute', N'U') IS NOT NULL
                SELECT TOP (1) @found=1 FROM LinkWinBzss.dbo.tb_Base_DlvRoute WITH (HOLDLOCK)
                WHERE DestCityId=@id AND IsDeleted=0;
            IF OBJECT_ID(N'LinkWinBzss.dbo.tb_Base_DlvStation', N'U') IS NOT NULL
               AND OBJECT_ID(N'LinkWinBzss.dbo.tb_Base_CityStation', N'U') IS NOT NULL
                SELECT TOP (1) @found=1 FROM LinkWinBzss.dbo.tb_Base_CityStation s WITH (HOLDLOCK)
                JOIN LinkWinBzss.dbo.tb_Base_DlvStation d WITH (HOLDLOCK) ON d.CityStationId=s.Id AND d.IsDeleted=0
                WHERE s.CityId=@id AND s.IsDeleted=0;
            SELECT @found;
            """, new { id });
        if (used is 1) throw new BusinessException("该城市已被派送路线引用，不能删除或更换国家");
    }

    protected override async Task ValidateDeleteAsync(City row, DbTransaction tx)
    {
        await CheckDeliveryRoutesAsync(row.Id, tx);
        // 独立安装基础系统时可能没有业务库。
        var used = await Fsql.Ado.ExecuteScalarAsync(tx, """
            IF OBJECT_ID(N'LinkWinBzss.dbo.tb_Base_CityStation', N'U') IS NOT NULL
                SELECT TOP (1) 1 FROM LinkWinBzss.dbo.tb_Base_CityStation WITH (HOLDLOCK)
                WHERE CityId=@id AND IsDeleted=0
            """, new { id = row.Id });
        if (used is 1)
            throw new BusinessException("该城市仍有站点，请先迁移或删除站点");
    }

    public async Task<(long total, List<City> items)> PageAsync(int page, int size, string? keyword, int? countryId = null, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (countryId.HasValue) select = select.Where(x => x.CountryId == countryId.Value);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where($"""
                ({DataNameStore.Public.Matches()} OR CHARINDEX(@kw,Remark)>0)
                """, new { kw });
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderByDescending(x => x.CreateTime).OrderByDescending(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}
