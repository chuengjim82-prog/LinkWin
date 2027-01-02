using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss;
using LinkWin.Ent.Bzss;

namespace LinkWin.Serv.Bzss;

internal static class BjPricing
{
    internal static void Validate<T, TRoute>(BjPricedItem<T, TRoute> item)
        where T : BjItem3QtyBase where TRoute : BjItem4DlvBase
    {
        if (item.RecMethod is not (1 or 2) || item.PriceMode is not (1 or 2 or 3 or 4))
            throw new BusinessException("收费方式或计价方式无效");
        item.Tiers ??= [];
        item.Routes ??= [];
        if (item.RecMethod == 1)
        {
            item.PriceMode = 1;
            item.Price = 0;
        }
        else if (item.PriceMode == 1)
            throw new BusinessException(BjPricingMessages.Mode);

        if (item.PriceMode == 4)
        {
            item.Price = 0;
            if (item.Tiers.Count != 0) throw new BusinessException("仅阶梯价允许设置数量区间");
            if (item.Routes.Count == 0) throw new BusinessException(BjPricingMessages.Required);
            var seen = new HashSet<(int, int)>();
            foreach (var route in item.Routes)
            {
                if (route == null || route.DlvRouteId <= 0 || route.CityStationId < 0)
                    throw new BusinessException(BjPricingMessages.Invalid);
                if (!seen.Add((route.DlvRouteId, route.CityStationId)))
                    throw new BusinessException(BjPricingMessages.Duplicate);
                if (route.Remark?.Length > 255) throw new BusinessException(BjPricingMessages.Remark);
                ValidatePrice(route.Price);
            }
            return;
        }
        if (item.Routes.Count != 0) throw new BusinessException(BjPricingMessages.Unexpected);
        if (item.PriceMode != 3)
        {
            if (item.Tiers.Count != 0) throw new BusinessException("仅阶梯价允许设置数量区间");
            ValidatePrice(item.Price);
            return;
        }

        item.Price = 0;
        if (item.Tiers.Count == 0) throw new BusinessException("请填写阶梯价");
        int? previous = null;
        foreach (var tier in item.Tiers)
        {
            if (tier == null || tier.BegQty < 0 || tier.EndQty < tier.BegQty)
                throw new BusinessException("阶梯数量必须非负，且结束数量不能小于开始数量");
            if (previous.HasValue && tier.BegQty != (long)previous.Value + 1)
                throw new BusinessException("数量区间包含两端，下一档起点必须等于上一档终点加 1");
            if (tier.Remark?.Length > 255) throw new BusinessException("阶梯备注不能超过 255 个字符");
            ValidatePrice(tier.Price);
            previous = tier.EndQty;
        }
    }

    private static void ValidatePrice(decimal price)
    {
        if (price is <= -1000000000000000m or >= 1000000000000000m || decimal.Round(price, 3) != price)
            throw new BusinessException(BjPricingMessages.Price);
    }
}
