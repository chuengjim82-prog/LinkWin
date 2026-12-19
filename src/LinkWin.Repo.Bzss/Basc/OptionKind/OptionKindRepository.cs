using System.Data.Common;
using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Basc;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Basc;

public partial class OptionKindRepository : RepositoryBase<OptionKind>, IOptionKindRepository
{
    public OptionKindRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<OptionKind?> GetAsync(long id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public Task<long> InsertAsync(OptionKind entity) => InsertEntityAsync(entity);
    public async Task<int> UpdateAsync(OptionKind entity)
    {
        // 编辑读到的旧快照不能把刚软删的类型重新启用。
        entity.UpdaterId = Current.UserId;
        entity.UpdaterNic = Current.UserNic;
        entity.UpdateTime = DateTime.UtcNow;
        var original = await GetAsync(entity.Id);
        var count = await Fsql.Update<OptionKind>().SetSource(entity).Where(x => !x.IsDeleted).ExecuteAffrowsAsync();
        if(count>0) AuditChanges.Record(original,entity);
        return count > 0 ? count : throw new BusinessException("选项类别不存在", ApiCodes.NotFound);
    }

    public Task<int> SoftDeleteAsync(long id) => WithActiveKindAsync(Fsql, id, async transaction =>
    {
        if (await Fsql.Select<OptionItem>().WithTransaction(transaction)
            .Where(x => x.KindId == id && !x.IsDeleted).AnyAsync())
            throw new BusinessException("该类别下仍有选项项目，请先移至其他类别或删除后再试");

        return await Fsql.Update<OptionKind>().WithTransaction(transaction)
            .Where(x => x.Id == id && !x.IsDeleted)
            .Set(x => x.IsDeleted, true)
            .Set(x => x.DeleterId, Current.UserId)
            .Set(x => x.DeleterNic, Current.UserNic)
            .Set(x => x.DeleteTime, DateTime.UtcNow)
            .ExecuteAffrowsAsync();
    }, deleting:true);

    // 删除类型和写入选项项先锁同一条类型记录，避免在检查与写入之间留下无归属的项。
    internal static async Task<T> WithActiveKindAsync<T>(IFreeSql orm, long id, Func<DbTransaction, Task<T>> write, bool deleting=false)
    {
        using var unit = orm.CreateUnitOfWork();
        var transaction = unit.GetOrBeginTransaction();
        var type = await orm.Select<OptionKind>().WithTransaction(transaction)
            .Where(x => x.Id == id && !x.IsDeleted).ForUpdate().FirstAsync();
        if (type == null) throw new BusinessException("选项类别不存在或已删除，请刷新后重试", ApiCodes.NotFound);
        var result = await write(transaction);
        unit.Commit();
        if(result is int count && count>0 && deleting)
        {
            var original=AuditChanges.Copy(type);
            type.IsDeleted=true;
            AuditChanges.Record(original,type);
        }
        return result;
    }

    public async Task<(long total, List<OptionKind> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x => x.KindCode.StartsWith(kw)
                || x.NameCn.Contains(kw)
                || (x.NameEn != null && x.NameEn.Contains(kw))
                || (x.NameAr != null && x.NameAr.Contains(kw))
                || (x.Remark != null && x.Remark.Contains(kw)));
        }
        var total = await select.CountAsync(ct);
        // 按排序号升序。相同排序号再按编号稳定分页。
        var items = await select.OrderBy(x => x.SortIdx).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }

}
