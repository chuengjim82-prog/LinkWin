using FreeSql;
using LinkWin.Ent.Bzss.Base;

namespace LinkWin.Repo.Bzss.Base;

internal static class QuoteFeeScope
{
    internal static ISelect<FeeItemXView> ForQuote(this ISelect<FeeItemXView> query,
        int kindId, int typeId, bool purchase)
    {
        query = query.Where(x => !x.IsDeleted && x.FeeItemIsActived == true
            && x.ServKindId == kindId && (x.ServTypeId == 0 || x.ServTypeId == typeId));
        return purchase ? query.Where(x => x.IsBuy == true) : query.Where(x => x.IsSale == true);
    }
}
