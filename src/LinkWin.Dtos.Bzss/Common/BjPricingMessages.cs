using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Bzss;

public static class BjPricingMessages
{
    public static readonly BackendMessage Mode = new("Quote.Pricing", nameof(Mode), "计价收费请选择固定价、阶梯价或路线价");
    public static readonly BackendMessage Required = new("Quote.Pricing", nameof(Required), "请填写路线价");
    public static readonly BackendMessage Invalid = new("Quote.Pricing", nameof(Invalid), "派送路线或关联站点无效");
    public static readonly BackendMessage Duplicate = new("Quote.Pricing", nameof(Duplicate), "同一路线和站点不能重复计价");
    public static readonly BackendMessage Remark = new("Quote.Pricing", nameof(Remark), "路线价备注不能超过 255 个字符");
    public static readonly BackendMessage Unexpected = new("Quote.Pricing", nameof(Unexpected), "仅路线价允许设置派送路线");
    public static readonly BackendMessage Price = new("Quote.Pricing", nameof(Price), "价格超出范围或超过三位小数");
    public static readonly BackendMessage Incomplete = new("Quote.Pricing", nameof(Incomplete), "报价价格未完整保存");
}
