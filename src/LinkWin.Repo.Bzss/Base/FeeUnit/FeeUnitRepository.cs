using System.Data.Common;
using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Bzss.Base;

public partial class FeeUnitRepository : RepositoryBase<FeeUnit, int>, IFeeUnitRepository
{
    public FeeUnitRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<FeeUnit?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public async Task<FeeUnit> LockAsync(int id, DbTransaction tx) =>
        await Fsql.Select<FeeUnit>().WithTransaction(tx).Where(x => x.Id == id && !x.IsDeleted)
            .ForUpdate().FirstAsync() ?? throw new BusinessException("费用单位不存在或已删除，请刷新后重试", ApiCodes.NotFound);

    public async Task<int> NameAreaAsync(DbTransaction tx, FeeUnit row)
    {
        var area = await DataNameStore.Bzss.RequireAreaAsync(tx, "Finis.FeeUnit", row.Id == 0 ? null : row.NameLtId);
        if (row.Id != 0 && await Fsql.Select<FeeUnit>().WithTransaction(tx)
            .AnyAsync(x => x.Id != row.Id && !x.IsDeleted && x.NameLtId == row.NameLtId))
            throw new BusinessException("多个费用单位关联同一名称，请先修复关联");
        return area;
    }

    public async Task InsertAsync(FeeUnit row, DbTransaction tx)
    {
        row.CreatorId = Current.UserId;
        row.CreatorNic = Current.UserNic;
        row.CreateTime = DateTime.UtcNow;
        row.Id = checked((int)await Fsql.Insert(row).WithTransaction(tx).ExecuteIdentityAsync());
    }

    public async Task EnsureEmptyAsync(int id, DbTransaction tx)
    {
        if (await Fsql.Select<FeeItem>().WithTransaction(tx).AnyAsync(x => x.FeeUnitId == id && !x.IsDeleted))
            throw new BusinessException("该单位仍有费用项目使用，请先更换费用单位");
    }

    public async Task SaveAsync(FeeUnit row, DbTransaction tx)
    {
        if (row.IsDeleted)
        {
            row.DeleterId = Current.UserId;
            row.DeleterNic = Current.UserNic;
            row.DeleteTime = DateTime.UtcNow;
        }
        else
        {
            row.UpdaterId = Current.UserId;
            row.UpdaterNic = Current.UserNic;
            row.UpdateTime = DateTime.UtcNow;
        }
        if (await Fsql.Update<FeeUnit>().WithTransaction(tx).SetSource(row)
            .Where(x => !x.IsDeleted).ExecuteAffrowsAsync() != 1)
            throw new BusinessException("费用单位已变更，请刷新后重试");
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
