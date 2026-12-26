using System.Data.Common;
using LinkWin.Core.Dtos;
using LinkWin.Entity;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public record GrantRows(DataRole Role, List<DataRoleUser> Members, List<DataRoleRule> Rules, List<DataRoleRuleItem> Items,
    List<DataInfo> Resources, List<int> Users, string? ReadOnlyReason = null);

public partial interface IDataRoleRepository
{
    Task<GrantRows> Grants(int id, DbTransaction? tx, CancellationToken ct);
    Task Change<T>(T row, DbTransaction tx) where T : CreateDeleteFields<int, DateTime>;
}

public partial class DataRoleRepository
{
    public async Task<GrantRows> Grants(int id, DbTransaction? tx, CancellationToken ct)
    {
        var role = await Fsql.Select<DataRole>().WithTransaction(tx).Where(x => x.Id == id && !x.IsDeleted)
            .FirstAsync(ct) ?? throw new BusinessException("数据角色不存在");
        var members = await Fsql.Select<DataRoleUser>().WithTransaction(tx)
            .Where(x => x.DataRoleId == id && !x.IsDeleted).ToListAsync(ct);
        var rules = await Fsql.Select<DataRoleRule>().WithTransaction(tx)
            .Where(x => x.DataRoleId == id && !x.IsDeleted).ToListAsync(ct);
        var ids = rules.Select(x => x.Id).ToArray();
        var items = await Fsql.Select<DataRoleRuleItem>().WithTransaction(tx)
            .Where(x => ids.Contains(x.DataRoleRuleId) && !x.IsDeleted).ToListAsync(ct);
        var resources = await Fsql.Select<DataInfo>().WithTransaction(tx)
            .Where(x => x.AppsId == role.AppsId && !x.IsDeleted)
            .OrderBy(x => x.SortIndex).OrderBy(x => x.Id).ToListAsync(ct);
        var users = await Fsql.Select<AppsUser, User>().WithTransaction(tx)
            .InnerJoin((a,u) => a.UserId == u.Id)
            .Where((a,u) => !a.IsDeleted && a.AppsId == role.AppsId && !u.IsDeleted && u.IsActived)
            .ToListAsync((a,u) => u.Id, ct);
        var result = new GrantRows(role, members, rules, items, resources, users);
        if (tx != null) return result;
        try
        {
            var idsAllowed = await RoleBoundary.Data(Fsql, null, Current.UserId, role, "grant", null, []);
            return idsAllowed == null ? result : result with
            {
                Users = users.Where(u => u != Current.UserId).ToList(),
                Resources = resources.Where(d => d.DataType == 1 || idsAllowed.Contains(d.Id)).ToList()
            };
        }
        catch (BusinessException ex) when (ex.Code == ApiCodes.Forbidden)
        {
            return result with { ReadOnlyReason = ex.Message };
        }
    }

    public async Task Change<T>(T row, DbTransaction tx) where T : CreateDeleteFields<int, DateTime>
    {
        if (row.Id == 0)
        {
            row.CreatorId = Current.UserId;
            row.CreatorNic = Current.UserNic;
            row.CreateTime = DateTime.UtcNow;
            row.Id = checked((int)await Fsql.Insert(row).WithTransaction(tx).ExecuteIdentityAsync());
            return;
        }
        row.IsDeleted = true;
        row.DeleterId = Current.UserId;
        row.DeleterNic = Current.UserNic;
        row.DeleteTime = DateTime.UtcNow;
        if (await Fsql.Update<T>().WithTransaction(tx).SetSource(row).Where(x => !x.IsDeleted).ExecuteAffrowsAsync() != 1)
            throw new BusinessException("授权已变更，请刷新后重试");
    }
}
