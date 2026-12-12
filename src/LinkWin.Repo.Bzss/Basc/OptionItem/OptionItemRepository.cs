using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Basc;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Basc;

public partial class OptionItemRepository : RepositoryBase<OptionItem>, IOptionItemRepository
{
    public OptionItemRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<OptionItem?> GetAsync(long id) => GetByIdAsync(id);
    public Task<long> InsertAsync(OptionItem entity) =>
        OptionTypeRepository.WithActiveTypeAsync(Fsql, entity.TypeId, transaction =>
        {
            entity.CreatorId = Current.UserId;
            entity.CreatorNic = Current.UserNic;
            entity.CreateTime = DateTime.UtcNow;
            entity.IsDeleted = false;
            return Fsql.Insert(entity).WithTransaction(transaction).ExecuteIdentityAsync();
        });

    public Task<int> UpdateAsync(OptionItem entity) =>
        OptionTypeRepository.WithActiveTypeAsync(Fsql, entity.TypeId, async transaction =>
        {
            entity.UpdaterId = Current.UserId;
            entity.UpdaterNic = Current.UserNic;
            entity.UpdateTime = DateTime.UtcNow;
            var count = await Fsql.Update<OptionItem>().WithTransaction(transaction)
                .SetSource(entity).Where(x => !x.IsDeleted).ExecuteAffrowsAsync();
            return count > 0 ? count : throw new BusinessException("选项项不存在", 404);
        });

    public Task<int> SoftDeleteAsync(long id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<OptionItem> items)> PageAsync(int page, int size, string? keyword, long? typeId = null)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (typeId is long id)
            select = select.Where(x => x.TypeId == id);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x => (x.ItemCode != null && x.ItemCode.Contains(kw)) || (x.ItemName != null && x.ItemName.Contains(kw)) || (x.Remark != null && x.Remark.Contains(kw)) || (x.CreatorNic != null && x.CreatorNic.Contains(kw)) || (x.UpdaterNic != null && x.UpdaterNic.Contains(kw)) || (x.DeleterNic != null && x.DeleterNic.Contains(kw)));
        }
        var total = await select.CountAsync();
        var items = await select.OrderByDescending(x => x.CreateTime).OrderByDescending(x => x.Id).Page(page, size).ToListAsync();
        return (total, items);
    }

}
