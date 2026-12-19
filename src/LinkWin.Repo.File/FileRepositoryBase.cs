using System.Linq.Expressions;
using System.Numerics;
using LinkWin.Core.Dtos;
using LinkWin.Entity;
using LinkWin.Repository;

namespace LinkWin.Repo.File;

// 文件表的审计字段和软删除列各不相同，主键类型由实体决定。
public abstract class FileRepositoryBase<TEntity, TKey>(IFreeSql database)
    where TEntity : EntityBase<TKey>
    where TKey : struct, IBinaryInteger<TKey>
{
    protected readonly IFreeSql Db = database;

    public async Task<TKey> InsertAsync(TEntity entity)
    {
        entity.Id = TKey.CreateChecked(await Db.Insert(entity).ExecuteIdentityAsync());
        AuditChanges.Record(null, entity);
        return entity.Id;
    }

    protected async Task UpdateExistingAsync(TEntity entity, Expression<Func<TEntity, bool>> active)
    {
        var before = AuditChanges.Sink == null ? null : await Db.Select<TEntity>(entity.Id).FirstAsync();
        var count = await Db.Update<TEntity>().SetSource(entity).Where(active).ExecuteAffrowsAsync();
        if (count != 1) throw new BusinessException("记录不存在或已删除", ApiCodes.NotFound);
        AuditChanges.Record(before, entity);
    }

    protected async Task<int> PurgeAsync(TKey id)
    {
        var rows = await Db.Delete<TEntity>(id).ExecuteDeletedAsync();
        foreach (var row in rows) AuditChanges.Record(row, null);
        return rows.Count;
    }
}
