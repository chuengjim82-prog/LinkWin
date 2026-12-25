using System.Data.Common;
using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Bzss.Base;

public partial class FeeUnitRepository : DataNameRepository<FeeUnit>, IFeeUnitRepository
{
    public FeeUnitRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser, DataNameStore.Bzss, "Finis.FeeUnit", "费用单位") { }

    public Task<FeeUnit?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    protected override Task ValidateDeleteAsync(FeeUnit row, DbTransaction tx) => EnsureEmptyAsync(row.Id, tx);

    public async Task EnsureEmptyAsync(int id, DbTransaction tx)
    {
        if (await Fsql.Select<FeeItem>().WithTransaction(tx).AnyAsync(x => x.FeeUnitId == id && !x.IsDeleted))
            throw new BusinessException("该单位仍有费用项目使用，请先更换费用单位");
    }

    public async Task<(long total, List<FeeUnit> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where("(CHARINDEX(@kw,Remark)>0 OR "
                + DataNameStore.Bzss.Matches() + ")", new { kw });
        }
        var total = await select.CountAsync(ct);
        // 按排序号升序。相同排序号再按编号稳定分页。
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }

}
