using System.Data.Common;
using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Bzss.Base;

public partial class FeeItemRepository : RepositoryBase<FeeItem, int>, IFeeItemRepository
{
    public FeeItemRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<FeeItem?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public async Task<FeeItem> LockAsync(int id, DbTransaction tx) =>
        await Fsql.Select<FeeItem>().WithTransaction(tx).Where(x => x.Id == id && !x.IsDeleted)
            .ForUpdate().FirstAsync() ?? throw new BusinessException("费用项目不存在或已删除，请刷新后重试", ApiCodes.NotFound);

    public async Task<int> NameAreaAsync(DbTransaction tx, FeeItem row)
    {
        var area = await DataNameStore.Bzss.RequireAreaAsync(tx, "Finis.FeeItem", row.Id == 0 ? null : row.NameLtId);
        if (row.Id != 0 && await Fsql.Select<FeeItem>().WithTransaction(tx)
            .AnyAsync(x => x.Id != row.Id && !x.IsDeleted && x.NameLtId == row.NameLtId))
            throw new BusinessException("多个费用项目关联同一名称，请先修复关联");
        return area;
    }

    public async Task InsertAsync(FeeItem row, DbTransaction tx)
    {
        row.CreatorId = Current.UserId;
        row.CreatorNic = Current.UserNic;
        row.CreateTime = DateTime.UtcNow;
        row.Id = checked((int)await Fsql.Insert(row).WithTransaction(tx).ExecuteIdentityAsync());
    }

    public async Task ValidateUnitAsync(int unitId, DbTransaction tx)
    {
        // 和费用单位删除操作锁定同一行。
        var unit = await Fsql.Select<FeeUnit>().WithTransaction(tx)
            .Where(x => x.Id == unitId && !x.IsDeleted).ForUpdate().FirstAsync();
        if (unit == null || !unit.IsActived)
            throw new BusinessException("费用单位不存在或已停用，请重新选择");
    }

    public async Task SaveAsync(FeeItem row, DbTransaction tx)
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
        if (await Fsql.Update<FeeItem>().WithTransaction(tx).SetSource(row)
            .Where(x => !x.IsDeleted).ExecuteAffrowsAsync() != 1)
            throw new BusinessException("费用项目已变更，请刷新后重试");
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
