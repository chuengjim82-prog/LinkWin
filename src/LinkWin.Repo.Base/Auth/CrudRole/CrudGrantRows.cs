using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;
using LinkWin.Repository.Localization;
using System.Data.Common;
using System.Security.Cryptography;
using System.Text.Json;

namespace LinkWin.Repo.Base.Auth;

public record CrudGrantRows(CrudRole Role, List<CrudInfo> Features, List<AppsMenu> Menus,
    List<CrudRoleCrud> Links, List<CrudRoleUser> Members, List<GrantUser> Users)
{
    public string? ReadOnlyReason { get; init; }
    public HashSet<int>? Assignable { get; init; }
    public string Version => Convert.ToHexString(SHA256.HashData(JsonSerializer.SerializeToUtf8Bytes(new
    {
        Role.Id, Role.AppsId, Role.RoleCode, Role.IsActived,
        Links = Links.OrderBy(x => x.Id).Select(x => new { x.Id, x.CrudInfoId }),
        Members = Members.OrderBy(x => x.Id).Select(x => new { x.Id, x.AuthUserId, x.BegDate, x.EndDate }),
        Features = Features.OrderBy(x => x.Id).Select(x => new { x.Id, x.ParentId, x.CrudCode, x.DataInfoId }),
        Menus = Menus.OrderBy(x => x.Id).Select(x => new { x.Id, x.ParentId, x.CrudInfoId, x.AllowAny })
    })));
}
