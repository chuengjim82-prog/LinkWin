using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Base.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Base;

public partial class ConsigneeNoRepository : RepositoryBase<ConsigneeNo>, IConsigneeNoRepository
{
    public ConsigneeNoRepository(
        [FromKeyedServices(DbKeys.Base)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<ConsigneeNo?> GetAsync(long id) => GetByIdAsync(id);
    public Task<long> InsertAsync(ConsigneeNo entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(ConsigneeNo entity) => UpdateEntityAsync(entity);
    public Task<int> SoftDeleteAsync(long id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<ConsigneeNo> items)> PageAsync(int page, int size, string? keyword)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            var consigneeIds = await Fsql.Select<Consignee>()
                .Where(x => !x.IsDeleted && (
                    (x.Code != null && x.Code.Contains(kw)) ||
                    (x.NameEn != null && x.NameEn.Contains(kw)) ||
                    (x.NameLc != null && x.NameLc.Contains(kw))))
                .ToListAsync(x => x.Id);
            var portIds = await Fsql.Select<SuppCustPort>()
                .Where(x =>
                    (x.Code != null && x.Code.Contains(kw)) ||
                    (x.NameEn != null && x.NameEn.Contains(kw)) ||
                    (x.NameCn != null && x.NameCn.Contains(kw)))
                .ToListAsync(x => x.Id);
            if (consigneeIds.Count == 0) consigneeIds.Add(-1);
            if (portIds.Count == 0) portIds.Add(-1);
            select = select.Where(x =>
                (x.AuthzNo != null && x.AuthzNo.Contains(kw)) ||
                (x.AuthzTypes != null && x.AuthzTypes.Contains(kw)) ||
                (x.AuthzExps != null && x.AuthzExps.Contains(kw)) ||
                (x.Remark != null && x.Remark.Contains(kw)) ||
                (x.FileNameO != null && x.FileNameO.Contains(kw)) ||
                consigneeIds.Contains(x.ConsigneeId) ||
                portIds.Contains(x.CustPortId));
        }
        var total = await select.CountAsync();
        var items = await select.Page(page, size).OrderByDescending(x => x.CreateTime).ToListAsync();
        return (total, items);
    }

    public async Task<Dictionary<long, string>> ConsigneeNamesAsync(IReadOnlyCollection<long> ids)
    {
        if (ids.Count == 0) return new Dictionary<long, string>();
        var rows = await Fsql.Select<Consignee>()
            .Where(x => ids.Contains(x.Id))
            .ToListAsync(x => new { x.Id, x.NameEn });
        return rows.ToDictionary(x => x.Id, x => x.NameEn ?? "");
    }

    public async Task<Dictionary<long, string>> CustPortNamesAsync(IReadOnlyCollection<long> ids)
    {
        if (ids.Count == 0) return new Dictionary<long, string>();
        var rows = await Fsql.Select<SuppCustPort>()
            .Where(x => ids.Contains(x.Id))
            .ToListAsync(x => new { x.Id, x.NameEn });
        return rows.ToDictionary(x => x.Id, x => x.NameEn ?? "");
    }
}
