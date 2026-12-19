using System.Data.Common;
using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repository;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Base.Basc;

public partial class OptionItemRepository : RepositoryBase<OptionItem, int>, IOptionItemRepository
{
    public OptionItemRepository(
        [FromKeyedServices(DbKeys.Base)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<OptionItem?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public async Task<OptionItem> LockAsync(int id, DbTransaction tx) =>
        await Fsql.Select<OptionItem>().WithTransaction(tx).Where(x => x.Id == id && !x.IsDeleted)
            .ForUpdate().FirstAsync() ?? throw new BusinessException("选项项目不存在或已删除，请刷新后重试", ApiCodes.NotFound);

    public async Task<int> NameAreaAsync(DbTransaction tx, OptionItem row)
    {
        if (row.Id != 0 && row.NameLtId <= 0) throw new BusinessException("选项项目名称关联无效");
        var area = await DataNameStore.Public.RequireAreaAsync(tx, "Basc.OptionItem", row.Id == 0 ? null : row.NameLtId);
        if (row.Id != 0 && await Fsql.Select<OptionItem>().WithTransaction(tx)
            .AnyAsync(x => x.Id != row.Id && !x.IsDeleted && x.NameLtId == row.NameLtId))
            throw new BusinessException("多个项目关联同一名称，请先修复关联");
        return area;
    }

    public async Task InsertAsync(OptionItem row, DbTransaction tx)
    {
        row.CreatorId = Current.UserId;
        row.CreatorNic = Current.UserNic;
        row.CreateTime = DateTime.UtcNow;
        row.Id = checked((int)await Fsql.Insert(row).WithTransaction(tx).ExecuteIdentityAsync());
    }

    public async Task SaveAsync(OptionItem row, DbTransaction tx)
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
        if (await Fsql.Update<OptionItem>().WithTransaction(tx).SetSource(row)
            .Where(x => !x.IsDeleted).ExecuteAffrowsAsync() != 1)
            throw new BusinessException("选项项目已变更，请刷新后重试");
    }

    public async Task<(long total, List<OptionItem> items)> PageAsync(int page, int size, string? keyword, int? kindId = null, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (kindId is int id) select = select.Where(x => x.KindId == id);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where("(CHARINDEX(@kw,ItemCode)=1 OR CHARINDEX(@kw,Remark)>0 OR "
                + DataNameStore.Public.Matches() + ")", new { kw });
        }
        var total = await select.CountAsync(ct);
        // 按排序号升序。相同排序号再按编号稳定分页。
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }

}
