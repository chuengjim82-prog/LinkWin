using System.Data.Common;
using FreeSql;
using LinkWin.Ent.Base.Auth;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repository;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Base.Basc;

public partial class OptionKindRepository : RepositoryBase<OptionKind, int>, IOptionKindRepository
{
    public OptionKindRepository(
        [FromKeyedServices(DbKeys.Base)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<OptionKind?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public Task<OptionKind> LockAsync(int id, DbTransaction tx) => LockKindAsync(Fsql, id, tx);

    private static async Task<OptionKind> LockKindAsync(IFreeSql orm, int id, DbTransaction tx) =>
        await orm.Select<OptionKind>().WithTransaction(tx).Where(x => x.Id == id && !x.IsDeleted)
            .ForUpdate().FirstAsync() ?? throw new BusinessException("选项类别不存在或已删除，请刷新后重试", ApiCodes.NotFound);

    public async Task<int> NameAreaAsync(DbTransaction tx, OptionKind row)
    {
        var area = await DataNameStore.Public.RequireAreaAsync(tx, "Basc.OptionKind", row.Id == 0 ? null : row.NameLtId);
        if (row.Id != 0 && await Fsql.Select<OptionKind>().WithTransaction(tx)
            .AnyAsync(x => x.Id != row.Id && !x.IsDeleted && x.NameLtId == row.NameLtId))
            throw new BusinessException("多个类别关联同一名称，请先修复关联");
        return area;
    }

    public async Task InsertAsync(OptionKind row, DbTransaction tx)
    {
        row.CreatorId = Current.UserId;
        row.CreatorNic = Current.UserNic;
        row.CreateTime = DateTime.UtcNow;
        row.Id = checked((int)await Fsql.Insert(row).WithTransaction(tx).ExecuteIdentityAsync());
    }

    public async Task EnsureEmptyAsync(int id, DbTransaction tx)
    {
        if (await Fsql.Select<OptionItem>().WithTransaction(tx).AnyAsync(x => x.KindId == id && !x.IsDeleted))
            throw new BusinessException("该类别下仍有选项项目，请先移至其他类别或删除后再试");
    }

    public async Task SaveAsync(OptionKind row, DbTransaction tx, bool created = false)
    {
        if (row.IsDeleted)
        {
            row.DeleterId = Current.UserId;
            row.DeleterNic = Current.UserNic;
            row.DeleteTime = DateTime.UtcNow;
        }
        else if (!created)
        {
            row.UpdaterId = Current.UserId;
            row.UpdaterNic = Current.UserNic;
            row.UpdateTime = DateTime.UtcNow;
        }
        if (await Fsql.Update<OptionKind>().WithTransaction(tx).SetSource(row)
            .Where(x => !x.IsDeleted).ExecuteAffrowsAsync() != 1)
            throw new BusinessException("选项类别已变更，请刷新后重试");
    }

    public async Task ValidateAsync(DbTransaction tx, OptionKind row)
    {
        if (row.AppsId < 0 || row.AppsId != 0 && !await Fsql.Select<AppsInfo>().WithTransaction(tx)
            .AnyAsync(x => x.Id == row.AppsId && !x.IsDeleted))
            throw new BusinessException("所属应用无效");
        if (await Fsql.Select<OptionKind>().WithTransaction(tx)
            .AnyAsync(x => !x.IsDeleted && x.Id != row.Id && x.AppsId == row.AppsId && x.KindCode == row.KindCode))
            throw new BusinessException("该应用下已存在相同的选项类别编码");
    }

    public async Task<int?> ResolveAsync(string appCode, string kindCode, CancellationToken ct)
    {
        var app = await Fsql.Select<AppsInfo>().Where(x => !x.IsDeleted && x.AppsCode == appCode)
            .FirstAsync(x => x.Id, ct);
        if (app <= 0) throw new BusinessException("所属应用无效", ApiCodes.Forbidden);
        return await Fsql.Select<OptionKind>()
            .Where(x => !x.IsDeleted && x.KindCode == kindCode && (x.AppsId == app || x.AppsId == 0))
            .OrderByDescending(x => x.AppsId).FirstAsync(x => (int?)x.Id, ct);
    }

    public async Task<(long total, List<OptionKind> items)> PageAsync(int page, int size, string? keyword, int? appsId, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (appsId is int id) select = select.Where(x => x.AppsId == id);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where("(CHARINDEX(@kw,KindCode)=1 OR CHARINDEX(@kw,Remark)>0 OR "
                + DataNameStore.Public.Matches() + ")", new { kw });
        }
        var total = await select.CountAsync(ct);
        // 按排序号升序。相同排序号再按编号稳定分页。
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }

}
