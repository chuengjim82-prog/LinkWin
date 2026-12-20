using LinkWin.Core.Dtos;
using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Bzss.Base;

public partial class Serv3NameRepository : CatalogRepository<Serv3Name>, IServ3NameRepository
{
    public Serv3NameRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<bool> HasCompositionAsync(int id, System.Data.Common.DbTransaction tx) =>
        Fsql.Select<Services>().WithTransaction(tx).AnyAsync(x => !x.IsDeleted && x.ServNameId == id);

    public Task<Serv3Name?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);

    public Task<Action> ReplacePartsAsync(System.Data.Common.DbTransaction tx, Serv3Name product, int[] ids) =>
        SavePartsAsync(tx, product, ids, appendOnly: false);

    public async Task AppendPartsAsync(int productId, int[] ids)
    {
        using var unit = Fsql.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        var product = await Fsql.Select<Serv3Name>().WithTransaction(tx)
            .Where(x => x.Id == productId && !x.IsDeleted).ForUpdate().FirstAsync()
            ?? throw new BusinessException("产品服务不存在", ApiCodes.NotFound);
        if (!await Fsql.Select<Serv1Kind>().WithTransaction(tx)
            .AnyAsync(x => x.Id == product.ServKindId && !x.IsDeleted && x.IsActived))
            throw new BusinessException("业务类型不可用");
        var recordChanges = await SavePartsAsync(tx, product, ids, appendOnly: true);
        unit.Commit();
        recordChanges();
    }

    private async Task<Action> SavePartsAsync(System.Data.Common.DbTransaction tx, Serv3Name product,
        int[] ids, bool appendOnly)
    {
        var now = DateTime.UtcNow;
        var selected = ids.ToHashSet();
        var ordered = new List<int>();
        if (ids.Length > 0)
        {
            ordered = await Fsql.Select<Serv4Item>().WithTransaction(tx)
                .Where(x => ids.Contains(x.Id) && !x.IsDeleted && x.IsActived && x.ServKindId == product.ServKindId)
                .OrderBy(x => x.SortIndex).OrderBy(x => x.Id).ToListAsync(x => x.Id);
            if (ordered.Count != ids.Length)
                throw new BusinessException("基础服务重复、已停用或业务类型不匹配");
        }

        var active = await Fsql.Select<Services>().WithTransaction(tx)
            .Where(x => x.ServNameId == product.Id && !x.IsDeleted && x.IsActived).ToListAsync();
        if (appendOnly)
        {
            if (active.Any(x => selected.Contains(x.ServItemId)))
                throw new BusinessException("所选基础服务已添加，请刷新后重试");
            selected.UnionWith(active.Select(x => x.ServItemId));
        }
        var kept = active.Where(x => selected.Contains(x.ServItemId)).ToList();
        if ((kept.Count != active.Count || kept.Count != selected.Count) &&
            await Fsql.Select<LinkWin.Ent.Bzss.Order.OrderReference>().WithTransaction(tx)
                .AnyAsync(x => x.ServNameId == product.Id && (x.IsDeleted == null || x.IsDeleted == false)))
            throw new BusinessException("产品已有订单，变更组成请新建产品");
        if (kept.Any(x => x.SortIndex == null) || kept.Select(x => x.SortIndex).Distinct().Count() != kept.Count
            || kept.Select(x => x.ServItemId).Distinct().Count() != kept.Count)
            throw new BusinessException("请先在服务组成中修正重复的基础服务或无效的执行顺序");

        var removed = active.Where(x => !selected.Contains(x.ServItemId)).ToList();
        var snapshots = removed.Select(x => AuditChanges.CaptureBefore(x)).ToList();
        foreach (var row in removed)
        {
            row.IsDeleted = true;
            row.DeleterId = Current.UserId;
            row.DeleterNic = Current.UserNic;
            row.DeleteTime = now;
        }
        if (removed.Count > 0)
            await Fsql.Update<Services>().WithTransaction(tx).SetSource(removed).ExecuteAffrowsAsync();

        var index = kept.Max(x => x.SortIndex) ?? 0;
        var added = new List<Services>();
        foreach (var id in ordered.Except(kept.Select(x => x.ServItemId)))
        {
            if (!product.IsActived) throw new BusinessException("请先启用产品服务再添加基础服务");
            if (index == int.MaxValue) throw new BusinessException("请先调整服务组成的执行顺序");
            added.Add(new Services
            {
                ServNameId = product.Id, ServItemId = id, SortIndex = ++index, IsActived = true,
                CreatorId = Current.UserId, CreatorNic = Current.UserNic, CreateTime = now
            });
        }
        if (added.Count > 0)
            added = await Fsql.Insert(added).WithTransaction(tx).ExecuteInsertedAsync();
        return () =>
        {
            for (var i = 0; i < removed.Count; i++) AuditChanges.Record(snapshots[i], removed[i]);
            foreach (var row in added) AuditChanges.Record(null, row);
        };
    }

    public async Task<(long total, List<Serv3Name> items)> PageAsync(int page, int size, string? keyword, int? servKindId, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (servKindId is int id)
            select = select.Where(x => x.ServKindId == id);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where("(CHARINDEX(@kw,Code)=1 OR CHARINDEX(@kw,Remark)>0 OR "
                + DataNameStore.Bzss.Matches() + ")", new { kw });
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }
}
