using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Auth;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial class UserRepository
{
    public Task<List<OptionItem>> TimeZonesAsync(CancellationToken ct)
        => Fsql.Select<OptionItem, OptionKind>().InnerJoin((i, k) => i.KindId == k.Id)
            .Where((i, k) => !i.IsDeleted && !k.IsDeleted && k.AppsId == 0 && k.KindCode == "TimeZone")
            .OrderBy((i, k) => i.SortIndex).OrderBy((i, k) => i.Id)
            .ToListAsync((i, k) => i, ct);

    public async Task SetMyTimeZoneAsync(string? code, CancellationToken ct)
    {
        using var unit = Fsql.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        var id = Current.UserId;
        var row = await Fsql.Select<User>().WithTransaction(tx)
            .Where(x => x.Id == id && x.IsActived && !x.IsDeleted).ForUpdate().FirstAsync(ct)
            ?? throw new BusinessException("用户不存在或已停用", ApiCodes.Forbidden);
        if (row.TimeZone == code) return;
        var before = AuditChanges.CaptureBefore(row);
        row.TimeZone = code;
        row.UpdaterId = id;
        row.UpdaterNic = Current.UserNic;
        row.UpdateTime = DateTime.UtcNow;
        if (await Fsql.Update<User>().WithTransaction(tx).SetSource(row)
            .UpdateColumns(x => new { x.TimeZone, x.UpdaterId, x.UpdaterNic, x.UpdateTime })
            .ExecuteAffrowsAsync(ct) != 1) throw new BusinessException("保存时区偏好失败");
        unit.Commit();
        AuditChanges.Record(before, row);
    }
}
