using System.Data.Common;
using FreeSql;
using LinkWin.Ent.Base.Auth;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repository;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Base.Basc;

public partial class OptionKindRepository : DataNameRepository<OptionKind>, IOptionKindRepository
{
    public OptionKindRepository(
        [FromKeyedServices(DbKeys.Base)] IFreeSql fsql,
        ICurrentUser currentUser, OptionScope scope)
        : base(fsql, currentUser, DataNameStore.Public, "Basc.OptionKind", "选项类别")
    {
        _scope = scope;
    }

    private readonly OptionScope _scope;

    private ISelect<OptionKind> Visible()
    {
        var query = Repo.Select.Where(x => !x.IsDeleted);
        if (_scope.AppsId is int app)
            query = query.Where(x => x.AppsId == app);
        return query;
    }

    public Task<OptionKind?> GetAsync(int id, CancellationToken ct = default) =>
        Visible().Where(x => x.Id == id).FirstAsync(ct)!;

    public override async Task<OptionKind> LockAsync(int id, DbTransaction tx)
    {
        var row = await base.LockAsync(id, tx);
        _scope.Require(row.AppsId);
        return row;
    }

    protected override Task ValidateDeleteAsync(OptionKind row, DbTransaction tx) => EnsureEmptyAsync(row.Id, tx);

    public async Task EnsureEmptyAsync(int id, DbTransaction tx)
    {
        if (await Fsql.Select<OptionItem>().WithTransaction(tx).AnyAsync(x => x.KindId == id && !x.IsDeleted))
            throw new BusinessException("该类别下仍有选项项目，请先移至其他类别或删除后再试");
    }

    public async Task ValidateAsync(DbTransaction tx, OptionKind row)
    {
        if (_scope.AppsId is int app) row.AppsId = app;
        if (row.AppsId < 0 || row.AppsId != 0 && !await Fsql.Select<AppsInfo>().WithTransaction(tx)
            .AnyAsync(x => x.Id == row.AppsId && !x.IsDeleted))
            throw new BusinessException(MessageKeys.InvalidApp);
        if (await Fsql.Select<OptionKind>().WithTransaction(tx)
            .AnyAsync(x => !x.IsDeleted && x.Id != row.Id && x.AppsId == row.AppsId && x.KindCode == row.KindCode))
            throw new BusinessException("该应用下已存在相同的选项类别编码");
    }

    public async Task<int?> ResolveAsync(string appCode, string kindCode, CancellationToken ct)
    {
        var app = await Fsql.Select<AppsInfo>().Where(x => !x.IsDeleted && x.AppsCode == appCode)
            .FirstAsync(x => x.Id, ct);
        if (app <= 0) throw new BusinessException(MessageKeys.InvalidApp, ApiCodes.Forbidden);
        return await Fsql.Select<OptionKind>()
            .Where(x => !x.IsDeleted && x.KindCode == kindCode && (x.AppsId == app || x.AppsId == 0))
            .OrderByDescending(x => x.AppsId).FirstAsync(x => (int?)x.Id, ct);
    }

    public async Task<(long total, List<OptionKind> items)> PageAsync(int page, int size, string? keyword, int? appsId, CancellationToken ct = default)
    {
        var select = Visible();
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
