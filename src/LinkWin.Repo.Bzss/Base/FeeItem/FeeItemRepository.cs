using System.Data.Common;
using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Bzss.Base;

public partial class FeeItemRepository : DataNameRepository<FeeItem>, IFeeItemRepository
{
    public FeeItemRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser, DataNameStore.Bzss, "Finis.FeeItem", "费用项目") { }

    public Task<FeeItem?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);

    public async Task ValidateUnitAsync(int unitId, DbTransaction tx)
    {
        // 和费用单位删除操作锁定同一行。
        var unit = await Fsql.Select<FeeUnit>().WithTransaction(tx)
            .Where(x => x.Id == unitId && !x.IsDeleted).ForUpdate().FirstAsync();
        if (unit == null || !unit.IsActived)
            throw new BusinessException("费用单位不存在或已停用，请重新选择");
    }

    public async Task<(long total, List<FeeItem> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where($"""
                (CHARINDEX(@kw,Remark)>0 OR CHARINDEX(@kw,SuppType)>0 OR {DataNameStore.Bzss.Matches()}
                OR FeeUnitId IN (SELECT Id FROM dbo.tb_Finis_FeeUnit WHERE IsDeleted=0 AND ({DataNameStore.Bzss.Matches()})))
                """, new { kw });
        }
        var total = await select.CountAsync(ct);
        // 按排序号升序。相同排序号再按编号稳定分页。
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }

}
