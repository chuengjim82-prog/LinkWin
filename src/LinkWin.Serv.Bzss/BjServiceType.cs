using LinkWin.Core.Dtos;
using LinkWin.Repo.Bzss.Base;

namespace LinkWin.Serv.Bzss;

internal static class BjServiceType
{
    internal static async Task<long> NormalizeAsync(IServ2TypeRepository types, long kindId, long? typeId)
    {
        if (kindId <= 0)
            throw new BusinessException("请选择业务类型");
        if (typeId is null or 0) return 0;
        if (typeId < 0) throw new BusinessException("业务子类编号不能为负数");
        var type = await types.GetAsync(typeId.Value);
        if (type == null || !type.IsActived || type.ServKindId != kindId)
            throw new BusinessException("请选择当前业务类型下已启用的业务子类");
        return typeId.Value;
    }
}
