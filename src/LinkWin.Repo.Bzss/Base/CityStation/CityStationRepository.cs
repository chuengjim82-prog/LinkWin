using System.Data.Common;
using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Bzss.Base;

public partial class CityStationRepository : DataNameRepository<CityStation>, ICityStationRepository
{
    public CityStationRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser, DataNameStore.Bzss, "Base.CityStation", "城市站点") { }

    public Task<CityStation?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);

    protected override Task ValidateDeleteAsync(CityStation row, DbTransaction tx) =>
        CheckDeliveryRoutesAsync(row.Id, tx);

    public async Task CheckDeliveryRoutesAsync(int id, DbTransaction tx)
    {
        var used = await Fsql.Ado.ExecuteScalarAsync(tx, """
            IF OBJECT_ID(N'dbo.tb_Base_DlvStation', N'U') IS NOT NULL
                SELECT TOP (1) 1 FROM dbo.tb_Base_DlvStation WITH (HOLDLOCK)
                WHERE CityStationId=@id AND IsDeleted=0
            """, new { id });
        if (used is 1) throw new BusinessException(DlvStationMessages.StationInUse);
    }

    public async Task ValidateCityAsync(int cityId, string chinese, DbTransaction tx)
    {
        var found = await Fsql.Ado.ExecuteScalarAsync(tx, """
            SELECT CASE
                WHEN DATALENGTH(CONVERT(varchar(max), @chinese)) > 250 THEN 2
                WHEN EXISTS (
                    SELECT 1 FROM LinkWinBase.dbo.tb_Basc_City WITH (HOLDLOCK)
                    WHERE Id = @cityId AND IsDeleted = 0
                ) THEN 1
                ELSE 0
            END
            """, new { cityId, chinese });
        if (found is 2) throw new BusinessException("站点中文名称过长");
        if (Convert.ToInt32(found) != 1)
            throw new BusinessException("请选择有效的城市");
    }

    public async Task<(long total, List<CityStation> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where("(CHARINDEX(@kw,Remark)>0 OR CityId IN (SELECT Id FROM LinkWinBase.dbo.tb_Basc_City "
                + "WHERE IsDeleted=0 AND " + DataNameStore.Bzss.Matches() + ") OR "
                + DataNameStore.Bzss.Matches() + ")", new { kw });
        }
        var total = await select.CountAsync(ct);
        // 按排序号升序。相同排序号再按编号稳定分页。
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}
