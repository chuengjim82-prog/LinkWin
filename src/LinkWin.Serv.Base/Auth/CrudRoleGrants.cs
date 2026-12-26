using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Repo.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial interface ICrudRoleService
{
    Task<object> Grants(int roleId, CancellationToken ct);
    Task<int> SaveGrants(int roleId, CrudGrantDto input, CancellationToken ct);
}

public partial class CrudRoleService
{
    public async Task<object> Grants(int roleId, CancellationToken ct)
    {
        var rows = await repo.ReadGrants(roleId, ct);
        var names = await texts.GetListAsync(rows.Features.Select(x => x.NameLtId)
            .Concat(rows.Menus.Select(x => x.NameLtId)).Distinct(), ct);
        string Name(int id, string code) => names.GetValueOrDefault(id)?.DisplayName ?? code;
        return new
        {
            rows.Version, rows.Role.IsActived, rows.Users, rows.ReadOnlyReason, rows.Assignable,
            Features = rows.Features.Select(f => new { f.Id, f.ParentId, Code = f.CrudCode, Name = Name(f.NameLtId, f.CrudCode) }),
            Menus = rows.Menus.Select(m => new { m.Id, m.ParentId, FeatureId = m.CrudInfoId ?? 0,
                Name = Name(m.NameLtId, m.MenuCode), m.IsHided, m.AllowAny }),
            Selected = rows.Links.Select(x => x.CrudInfoId).Distinct(),
            Members = rows.Members.Select(m => new CrudMemberDto(m.AuthUserId, m.BegDate, m.EndDate))
        };
    }

    public Task<int> SaveGrants(int roleId, CrudGrantDto input, CancellationToken ct)
    {
        if (input.Add == null || input.Remove == null || input.RemoveUsers == null || input.Members == null ||
            input.Members.Any(m => m == null || m.BegDate?.Date > m.EndDate?.Date))
            throw new BusinessException("请检查授权明细及成员有效期");
        static bool Invalid(IEnumerable<int> values)
        {
            var ids = new HashSet<int>();
            return values.Any(id => id <= 0 || !ids.Add(id));
        }
        if (Invalid(input.Add.Concat(input.Remove)) || Invalid(input.RemoveUsers.Concat(input.Members.Select(m => m.UserId))))
            throw new BusinessException("授权对象无效或重复");
        return repo.SaveGrants(roleId, new(input.Version, input.Add, input.Remove,
            input.Members.Select(m => new MemberChange(m.UserId, m.BegDate, m.EndDate)).ToArray(), input.RemoveUsers), ct);
    }
}
