using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial class UserService
{
    public async Task<List<TimeZoneOptionDto>> TimeZonesAsync(CancellationToken ct)
    {
        var items = await _repo.TimeZonesAsync(ct);
        var names = await _languages.ResolveDisplayNamesAsync(items.Select(x => (x.NameLtId, x.NameLtCn)), ct);
        return items.Where(i => DisplayTimeZone.Supported(i.ItemCode))
            .Select(i => new TimeZoneOptionDto(i.ItemCode, names.GetValueOrDefault(i.NameLtId) ?? i.ItemCode))
            .ToList();
    }

    public async Task SetMyTimeZoneAsync(string? code, CancellationToken ct)
    {
        if (code != null && (!(await _repo.TimeZonesAsync(ct)).Any(i => i.ItemCode == code) || !DisplayTimeZone.Supported(code)))
            throw new BusinessException("请选择有效的系统时区");
        await _repo.SetMyTimeZoneAsync(code, ct);
    }
}
