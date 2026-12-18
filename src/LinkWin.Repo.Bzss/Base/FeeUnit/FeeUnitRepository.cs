using FreeSql;
using LinkWin.Core.Dtos;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial class FeeUnitRepository : RepositoryBase<FeeUnit>, IFeeUnitRepository
{
    public FeeUnitRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<FeeUnit?> GetAsync(long id) => GetByIdAsync(id);
    public Task<long> InsertAsync(FeeUnit entity) => InsertEntityAsync(entity);
    public async Task<int> UpdateAsync(FeeUnit entity, FeeUnit? before = null)
    {
        entity.UpdaterId = Current.UserId;
        entity.UpdaterNic = Current.UserNic;
        entity.UpdateTime = DateTime.UtcNow;
        var count = await Fsql.Update<FeeUnit>().SetSource(entity)
            .Where(x => !x.IsDeleted).ExecuteAffrowsAsync();
        if (count == 0) throw new BusinessException("费用单位不存在", 404);
        AuditChanges.Record(before, entity);
        return count;
    }

    public async Task<int> SoftDeleteAsync(long id)
    {
        using var unit = Fsql.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        var entity = await Fsql.Select<FeeUnit>().WithTransaction(tx)
            .Where(x => x.Id == id && !x.IsDeleted).ForUpdate().FirstAsync()
            ?? throw new BusinessException("费用单位不存在", 404);
        if (await Fsql.Select<FeeItem>().WithTransaction(tx).AnyAsync(x => x.FeeUnitId == id && !x.IsDeleted))
            throw new BusinessException("该单位仍有费用项目使用，请先更换费用单位");
        var before = AuditChanges.Copy(entity);
        entity.IsDeleted = true;
        entity.DeleterId = Current.UserId;
        entity.DeleterNic = Current.UserNic;
        entity.DeleteTime = DateTime.UtcNow;
        var count = await Fsql.Update<FeeUnit>().WithTransaction(tx).SetSource(entity).ExecuteAffrowsAsync();
        unit.Commit();
        AuditChanges.Record(before, entity);
        return count;
    }

    public async Task<(long total, List<FeeUnit> items)> PageAsync(int page, int size, string? keyword)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x =>
                (x.NameEn != null && x.NameEn.Contains(kw)) ||
                (x.NameCn != null && x.NameCn.Contains(kw)) ||
                (x.NameAr != null && x.NameAr.Contains(kw)) ||
                (x.Remark != null && x.Remark.Contains(kw)));
        }
        var total = await select.CountAsync();
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync();
        return (total, items);
    }
}
