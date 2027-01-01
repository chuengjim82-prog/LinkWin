using LinkWin.Core.Dtos;

namespace LinkWin.Repo.Base.Basc;

// 仅管理接口设置范围。普通字典查询仍由 ResolveAsync 按应用优先、公共兜底。
public sealed class OptionScope
{
    public int? AppsId { get; set; }

    public void Require(int owner)
    {
        if (AppsId.HasValue && owner != AppsId)
            throw new BusinessException("无权管理其他应用或公共选项", ApiCodes.Forbidden);
    }
}
