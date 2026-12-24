using FreeSql;
using LinkWin.Ent.Bzss.Base;

namespace LinkWin.Repo.Bzss.Base;

internal static class QuoteFeeScope
{
    internal static ISelect<FeeItemXView> ForQuote(this ISelect<FeeItemXView> query,
        IFreeSql db, int kindId, int typeId, int productId, bool purchase)
    {
        query = query.Where(x => !x.IsDeleted && x.FeeItemIsActived == true
            && x.ServKindId == kindId && (x.ServTypeId == 0 || x.ServTypeId == typeId));
        query = query.Where(x => x.ServItemId > 0 && db.Select<Services>().Any(part =>
            part.ServNameId == productId && part.IsActived && !part.IsDeleted && part.ServItemId == x.ServItemId));
        return purchase ? query.Where(x => x.IsBuy == true) : query.Where(x => x.IsSale == true);
    }
}
