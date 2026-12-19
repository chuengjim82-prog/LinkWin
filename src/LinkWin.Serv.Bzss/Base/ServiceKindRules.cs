using LinkWin.Core.Dtos;
using LinkWin.Repo.Bzss.Base;

namespace LinkWin.Serv.Bzss.Base;

internal static class ServiceKindRules
{
    public static async Task RequireKindAsync(this IServ1KindRepository kinds, int id, bool active)
    {
        var kind = await kinds.GetAsync(id) ?? throw new BusinessException("业务类型不存在");
        if (active && !kind.IsActived)
            throw new BusinessException("业务类型已停用");
    }
}
