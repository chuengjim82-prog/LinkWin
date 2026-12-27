using System.Data.Common;
using LinkWin.Core.Dtos;
using LinkWin.Entity;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public record GrantRows(DataRole Role, List<DataRoleUser> Members, List<DataRoleRule> Rules, List<DataRoleRuleItem> Items,
    List<DataInfo> Resources, List<int> Users, string? ReadOnlyReason = null);
