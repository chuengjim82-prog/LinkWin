using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Basc;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Basc;

public partial class OptionItemRepository : RepositoryBase<OptionItem, int>, IOptionItemRepository
{
    public OptionItemRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<OptionItem?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public async Task<int> InsertAsync(OptionItem entity)
    {
        var id=await OptionKindRepository.WithActiveKindAsync(Fsql, entity.KindId, async transaction =>
        {
            entity.CreatorId = Current.UserId;
            entity.CreatorNic = Current.UserNic;
            entity.CreateTime = DateTime.UtcNow;
            entity.IsDeleted = false;
            return checked((int)await Fsql.Insert(entity).WithTransaction(transaction).ExecuteIdentityAsync());
        });
        entity.Id=id;
        AuditChanges.Record(null,entity);
        return id;
    }

    public async Task<int> UpdateAsync(OptionItem entity)
    {
        OptionItem? before=null;
        var result=await OptionKindRepository.WithActiveKindAsync(Fsql, entity.KindId, async transaction =>
        {
            before=await Fsql.Select<OptionItem>().WithTransaction(transaction).Where(x=>x.Id==entity.Id).ForUpdate().FirstAsync();
            entity.UpdaterId = Current.UserId;
            entity.UpdaterNic = Current.UserNic;
            entity.UpdateTime = DateTime.UtcNow;
            var count = await Fsql.Update<OptionItem>().WithTransaction(transaction)
                .SetSource(entity).Where(x => !x.IsDeleted).ExecuteAffrowsAsync();
            return count > 0 ? count : throw new BusinessException("选项项不存在", ApiCodes.NotFound);
        });
        AuditChanges.Record(before,entity);
        return result;
    }

    public Task<int> SoftDeleteAsync(int id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<OptionItem> items)> PageAsync(int page, int size, string? keyword, int? kindId = null, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (kindId is int id)
            select = select.Where(x => x.KindId == id);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x => x.ItemCode.StartsWith(kw)
                || x.NameCn.Contains(kw)
                || (x.NameEn != null && x.NameEn.Contains(kw))
                || (x.NameAr != null && x.NameAr.Contains(kw))
                || (x.Remark != null && x.Remark.Contains(kw)));
        }
        var total = await select.CountAsync(ct);
        // 按排序号升序。相同排序号再按编号稳定分页。
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }

}
