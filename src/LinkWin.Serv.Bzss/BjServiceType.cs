using LinkWin.Core.Dtos;
using LinkWin.Repo.Bzss.Base;

namespace LinkWin.Serv.Bzss;

internal static class BjServiceType
{
    internal static async Task ValidateProductAsync(IServ3NameRepository products, int kindId, int? id, bool purchase)
    {
        if (id is not > 0) throw new BusinessException("请先在报价主表选择产品服务");
        var product = await products.GetAsync(id.Value);
        if (product == null || product.IsDeleted || !product.IsActived || product.ServKindId != kindId
            || !(purchase ? product.IsBuy : product.IsSale))
            throw new BusinessException("请选择当前业务类型和报价方向下已启用的产品服务");
    }

    internal static async Task<int> NormalizeAsync(IServ2TypeRepository types, int kindId, int? typeId)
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
