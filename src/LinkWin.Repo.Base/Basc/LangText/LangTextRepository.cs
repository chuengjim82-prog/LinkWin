using System.Data.Common;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repository;
using Microsoft.Extensions.DependencyInjection;

namespace LinkWin.Repo.Base.Basc;

public partial class LangTextRepository(
    [FromKeyedServices(DbKeys.Base)] IFreeSql db, ICurrentUser user)
    : RepositoryBase<LangText, int>(db, user), ILangTextRepository
{
    public Task<List<int>> TextAreaIdsAsync(CancellationToken ct) =>
        Fsql.Select<LangText>().Where(x => !x.IsDeleted).Distinct().ToListAsync(x => x.AreaId, ct);

    public Task<bool> HasTextsAsync(int areaId, DbTransaction tx, CancellationToken ct) =>
        Fsql.Select<LangText>().WithTransaction(tx).AnyAsync(x => !x.IsDeleted && x.AreaId == areaId, ct);

    public async Task<(long Total, List<LangText> Rows)> PageAsync(
        int areaId, int? missingLanguageId, PagedQuery query, CancellationToken ct)
    {
        var rows = Fsql.Select<LangText>().Where(x => !x.IsDeleted && x.AreaId == areaId);
        var kw = KeywordQueryExtensions.Normalize(query.Keyword);
        if (kw != null)
            rows = rows.Where(x => x.TextCode.Contains(kw) || x.TextName.Contains(kw) || x.DefaultVal.Contains(kw)
                || Fsql.Select<LangTextItem>().Any(i => i.LangTextId == x.Id && !i.IsDeleted && i.LangTextVal.Contains(kw)));
        if (missingLanguageId is int lang)
            rows = rows.Where(x => !Fsql.Select<LangTextItem>().Any(i => i.LangTextId == x.Id && !i.IsDeleted && i.LanguageId == lang));
        var total = await rows.CountAsync(ct);
        return (total, await rows.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(query.Page, query.Size).ToListAsync(ct));
    }
}
