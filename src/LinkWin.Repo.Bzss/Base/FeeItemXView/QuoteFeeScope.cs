using FreeSql;
using LinkWin.Ent.Bzss.Base;

namespace LinkWin.Repo.Bzss.Base;

internal static class QuoteFeeScope
{
    // 收支关联可在费用项目软删除后保留，选费时须核对费用主表。
    internal static ISelect<FeeItemXView> WithExistingFee(this ISelect<FeeItemXView> query, IFreeSql db)
        => query.Where(x => db.Select<FeeItem>().Any(fee => fee.Id == x.FeeItemId && !fee.IsDeleted));

    internal static ISelect<FeeItemXView> ForSubtype(this ISelect<FeeItemXView> query, IFreeSql db, int typeId)
        => query.Where(x => x.IsCommon || db.Select<FeeItemXs>().Any(s => !s.IsDeleted && s.FeeItemXId == x.Id && s.ServTypeId == typeId));

    internal static ISelect<FeeItemXView> ForQuote(this ISelect<FeeItemXView> query,
        IFreeSql db, int kindId, int typeId, int productId, bool purchase)
    {
        query = query.WithExistingFee(db).ForSubtype(db, typeId).Where(x => !x.IsDeleted && x.FeeItemIsActived == true
            && x.ServKindId == kindId);
        query = query.Where(x => x.ServItemId > 0 && db.Select<Services>().Any(part =>
            part.ServNameId == productId && part.IsActived && !part.IsDeleted && part.ServItemId == x.ServItemId));
        return purchase ? query.Where(x => x.IsBuy == true) : query.Where(x => x.IsSale == true);
    }
}
