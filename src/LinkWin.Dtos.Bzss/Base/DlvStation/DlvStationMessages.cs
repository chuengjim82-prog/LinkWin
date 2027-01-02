using LinkWin.Core.Dtos;

namespace LinkWin.Dtos.Bzss.Base;

public static class DlvStationMessages
{
    public static readonly BackendMessage InvalidRoute = new("Base.DlvStation", nameof(InvalidRoute), "请选择有效的派送路线");
    public static readonly BackendMessage InvalidStation = new("Base.DlvStation", nameof(InvalidStation), "请选择路线所在国家已启用的城市站点");
    public static readonly BackendMessage Duplicate = new("Base.DlvStation", nameof(Duplicate), "该路线已关联此站点");
    public static readonly BackendMessage RouteInUse = new("Base.DlvStation", nameof(RouteInUse), "该路线已关联派送站点，不能删除、停用或更换国家");
    public static readonly BackendMessage StationInUse = new("Base.DlvStation", nameof(StationInUse), "该城市站点已关联派送路线，不能删除、停用或更换城市");
}
