using System.Data.Common;
using LinkWin.Core.Dtos;
using LinkWin.Repository.Localization;
using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial class Serv4ItemAttnRepository : RepositoryBase<Serv4ItemAttn, long>, IServ4ItemAttnRepository
{
    public Serv4ItemAttnRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<Serv4ItemAttn?> GetAsync(long id, CancellationToken ct = default) => GetByIdAsync(id, ct);

    public async Task<(long total, List<Serv4ItemAttn> items)> PageAsync(int page, int size, string? keyword, long? servItemId, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (servItemId is long id)
            select = select.Where(x => x.ServItemId == id);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where("(CHARINDEX(@kw,AttnType)>0 OR CHARINDEX(@kw,FileType)>0 OR CHARINDEX(@kw,Remark)>0 OR "
                + DataNameStore.Bzss.Matches() + ")", new { kw });
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }

    public async Task<Serv4ItemAttn> LockAsync(long id, DbTransaction tx) =>
        await Fsql.Select<Serv4ItemAttn>().WithTransaction(tx).Where(x => x.Id == id && !x.IsDeleted).ForUpdate().FirstAsync()
            ?? throw new BusinessException("记录不存在或已删除", ApiCodes.NotFound);

    public async Task<int> AreaAsync(Serv4ItemAttn row, DbTransaction tx)
    {
        var area = await DataNameStore.Bzss.RequireAreaAsync(tx, "Base.Serv4ItemAttn", row.NameLtId);
        if (row.NameLtId.HasValue && await Fsql.Select<Serv4ItemAttn>().WithTransaction(tx)
            .AnyAsync(x => !x.IsDeleted && x.Id != row.Id && x.NameLtId == row.NameLtId))
            throw new BusinessException("多条记录关联同一名称，请先修复关联");
        return area;
    }

    public async Task PersistAsync(Serv4ItemAttn row, DbTransaction tx)
    {
        if (row.Id == 0)
        {
            row.CreatorId = Current.UserId;
            row.CreatorNic = Current.UserNic;
            row.CreateTime = DateTime.UtcNow;
            row.Id = await Fsql.Insert(row).WithTransaction(tx).ExecuteIdentityAsync();
            return;
        }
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
        if (await Fsql.Update<Serv4ItemAttn>().WithTransaction(tx).SetSource(row)
            .Where(x => !x.IsDeleted).ExecuteAffrowsAsync() != 1)
            throw new BusinessException("记录已被删除，请刷新后重试");
    }
}
