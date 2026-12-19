using FreeSql;
using LinkWin.Core.Dtos;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial class FeeItemRepository : RepositoryBase<FeeItem, int>, IFeeItemRepository
{
    public FeeItemRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<FeeItem?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public async Task<int> InsertAsync(FeeItem entity)
    {
        await SaveAsync(entity, null, true);
        return entity.Id;
    }

    public Task<int> UpdateAsync(FeeItem entity, FeeItem? before = null) => SaveAsync(entity, before, false);

    private async Task<int> SaveAsync(FeeItem entity, FeeItem? before, bool creating)
    {
        // 与删除单位锁定同一行，避免校验通过后单位被删除。
        using var unit = Fsql.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        var feeUnit = await Fsql.Select<FeeUnit>().WithTransaction(tx)
            .Where(x => x.Id == entity.FeeUnitId && !x.IsDeleted).ForUpdate().FirstAsync();
        if (feeUnit == null || !feeUnit.IsActived)
            throw new BusinessException("费用单位不存在或已停用，请重新选择");
        if (creating)
        {
            entity.CreatorId = Current.UserId;
            entity.CreatorNic = Current.UserNic;
            entity.CreateTime = DateTime.UtcNow;
            entity.IsDeleted = false;
            entity.Id = checked((int)await Fsql.Insert(entity).WithTransaction(tx).ExecuteIdentityAsync());
        }
        else
        {
            entity.UpdaterId = Current.UserId;
            entity.UpdaterNic = Current.UserNic;
            entity.UpdateTime = DateTime.UtcNow;
            if (await Fsql.Update<FeeItem>().WithTransaction(tx).SetSource(entity)
                .Where(x => !x.IsDeleted).ExecuteAffrowsAsync() == 0)
                throw new BusinessException("费用项目不存在", ApiCodes.NotFound);
        }
        unit.Commit();
        AuditChanges.Record(before, entity);
        return 1;
    }
    public Task<int> SoftDeleteAsync(int id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<FeeItem> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x =>
                (x.NameEn != null && x.NameEn.Contains(kw)) ||
                (x.NameCn != null && x.NameCn.Contains(kw)) ||
                (x.NameAr != null && x.NameAr.Contains(kw)) ||
                Fsql.Select<FeeUnit>().Any(u => u.Id == x.FeeUnitId && !u.IsDeleted &&
                    (u.NameCn.Contains(kw) || u.NameEn.Contains(kw) || u.NameAr.Contains(kw))) ||
                (x.SuppType != null && x.SuppType.Contains(kw)) ||
                (x.Remark != null && x.Remark.Contains(kw)));
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}
