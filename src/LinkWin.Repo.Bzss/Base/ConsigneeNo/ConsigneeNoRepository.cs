using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial class ConsigneeNoRepository : RepositoryBase<ConsigneeNo, int>, IConsigneeNoRepository
{
    public ConsigneeNoRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<ConsigneeNo?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public Task<int> InsertAsync(ConsigneeNo entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(ConsigneeNo entity, ConsigneeNo? before = null) => UpdateEntityAsync(entity, before);
    public Task<int> SoftDeleteAsync(int id) => SoftDeleteByIdAsync(id);

    private ISelect<ConsigneeNo, Consignee, CustPort> WithNames() =>
        Fsql.Select<ConsigneeNo, Consignee, CustPort>()
            .LeftJoin((a, c, p) => a.ConsigneeId == c.Id)
            .LeftJoin((a, c, p) => a.CustPortId == p.Id && !p.IsDeleted)
            .Where((a, c, p) => !a.IsDeleted);

    private static readonly System.Linq.Expressions.Expression<Func<ConsigneeNo, Consignee, CustPort, ConsigneeNoRow>>
        Projection = (a, c, p) => new ConsigneeNoRow
        {
            Entity = a,
            ConsigneeName = c.NameEn,
            CustPortName = p.Code,
            PortTextCn = p.NameLtCn,
            PortTextId = (int?)p.NameLtId
        };

    public async Task<ConsigneeNoRow?> GetWithNamesAsync(int id, CancellationToken ct = default) =>
        (await WithNames().Where((a, c, p) => a.Id == id).Limit(1).ToListAsync(Projection, ct)).FirstOrDefault();

    public async Task<(long total, List<ConsigneeNoRow> items)> PageAsync(int page, int size, string? keyword, List<int> portIds, CancellationToken ct = default)
    {
        var select = WithNames();
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where((a, c, p) =>
                (a.AuthzNo != null && a.AuthzNo.Contains(kw)) ||
                (a.AuthzTypes != null && a.AuthzTypes.Contains(kw)) ||
                (a.AuthzExps != null && a.AuthzExps.Contains(kw)) ||
                (a.Remark != null && a.Remark.Contains(kw)) ||
                (a.FileNameO != null && a.FileNameO.Contains(kw)) ||
                (!c.IsDeleted && (
                    (c.Code != null && c.Code.StartsWith(kw)) ||
                    (c.NameEn != null && c.NameEn.Contains(kw)) ||
                    (c.NameLc != null && c.NameLc.Contains(kw)))) ||
                (p.Code != null && p.Code.StartsWith(kw)) || p.Num.ToString() == kw || portIds.Contains(a.CustPortId));
        }

        var total = await select.CountAsync(ct);
        var items = await select.OrderByDescending((a, c, p) => a.CreateTime)
            .OrderByDescending((a, c, p) => a.Id).Page(page, size).ToListAsync(Projection, ct);
        return (total, items);
    }
}
