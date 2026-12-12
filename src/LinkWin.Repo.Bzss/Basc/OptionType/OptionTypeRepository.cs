using System.Data.Common;
using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Basc;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Basc;

public partial class OptionTypeRepository : RepositoryBase<OptionType>, IOptionTypeRepository
{
    public OptionTypeRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<OptionType?> GetAsync(long id) => GetByIdAsync(id);
    public Task<long> InsertAsync(OptionType entity) => InsertEntityAsync(entity);
    public async Task<int> UpdateAsync(OptionType entity)
    {
        // 编辑读到的旧快照不能把刚软删的类型重新启用。
        entity.UpdaterId = Current.UserId;
        entity.UpdaterNic = Current.UserNic;
        entity.UpdateTime = DateTime.UtcNow;
        var count = await Fsql.Update<OptionType>().SetSource(entity).Where(x => !x.IsDeleted).ExecuteAffrowsAsync();
        return count > 0 ? count : throw new BusinessException("选项类型不存在", 404);
    }

    public Task<int> SoftDeleteAsync(long id) => WithActiveTypeAsync(Fsql, id, async transaction =>
    {
        if (await Fsql.Select<OptionItem>().WithTransaction(transaction)
            .Where(x => x.TypeId == id && !x.IsDeleted).AnyAsync())
            throw new BusinessException("该类型下仍有选项项，请先移至其他类型或删除后再试");

        return await Fsql.Update<OptionType>().WithTransaction(transaction)
            .Where(x => x.Id == id && !x.IsDeleted)
            .Set(x => x.IsDeleted, true)
            .Set(x => x.DeleterId, Current.UserId)
            .Set(x => x.DeleterNic, Current.UserNic)
            .Set(x => x.DeleteTime, DateTime.UtcNow)
            .ExecuteAffrowsAsync();
    });

    // 删除类型和写入选项项先锁同一条类型记录，避免在检查与写入之间留下无归属的项。
    internal static async Task<T> WithActiveTypeAsync<T>(IFreeSql orm, long id, Func<DbTransaction, Task<T>> write)
    {
        using var unit = orm.CreateUnitOfWork();
        var transaction = unit.GetOrBeginTransaction();
        var type = await orm.Select<OptionType>().WithTransaction(transaction)
            .Where(x => x.Id == id && !x.IsDeleted).ForUpdate().FirstAsync();
        if (type == null) throw new BusinessException("选项类型不存在或已删除，请刷新后重试", 404);
        var result = await write(transaction);
        unit.Commit();
        return result;
    }

    public async Task<(long total, List<OptionType> items)> PageAsync(int page, int size, string? keyword)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x => (x.Code != null && x.Code.Contains(kw)) || (x.Name != null && x.Name.Contains(kw)) || (x.Remark != null && x.Remark.Contains(kw)) || (x.CreatorNic != null && x.CreatorNic.Contains(kw)) || (x.UpdaterNic != null && x.UpdaterNic.Contains(kw)) || (x.DeleterNic != null && x.DeleterNic.Contains(kw)));
        }
        var total = await select.CountAsync();
        // 同一时间创建的类型也要有稳定的页内顺序，便于保存后定位。
        var items = await select.OrderByDescending(x => x.CreateTime).OrderByDescending(x => x.Id).Page(page, size).ToListAsync();
        return (total, items);
    }

}
