using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repo.Base.Auth;
using System.Security.Cryptography;

namespace LinkWin.Api.Base.Infrastructure;

public sealed class SsoSessions(ISessionRepository repository)
{
    public static RefreshCookie? Parse(string? raw)
    {
        if (raw is not { Length: 97 } || raw[32]!='.' ||
            !Guid.TryParseExact(raw[..32],"N",out var id)) return null;
        try { return new(id, SHA256.HashData(Convert.FromHexString(raw[33..]))); }
        catch (FormatException) { return null; }
    }

    public async Task<List<AppGrant>> Grants(int userId, Guid? session = null, bool includeLinkedApps = false)
    {
        var rows = await repository.GrantsAsync(userId, session, includeLinkedApps);
        return rows.Select(row => new AppGrant(row.AppsCode, row.AppsName, row.IsAdmin, row.Id, row.WebUrl,
            row.Preference, row.NameLtId, row.AppAdmin, row.AvatarId, row.TimeZone, row.NameLtCn)).ToList();
    }

    public static AppGrant Require(List<AppGrant> grants, string code)
    {
        return grants.FirstOrDefault(a => a.AppsCode == code) ?? throw new BusinessException(MessageKeys.AppDenied, ApiCodes.Forbidden);
    }

    public async Task<string> Create(User user, Guid id, RefreshCookie? prior)
    {
        var token = RandomNumberGenerator.GetBytes(32);
        await repository.CreateAsync(user, id, prior?.Id, prior?.Hash, SHA256.HashData(token));
        return $"{id:N}.{Convert.ToHexString(token)}";
    }

    public async Task<(User User, string? Cookie, DateTime Expiry, AppGrant Grant)> Refresh(RefreshCookie cookie, string code)
    {
        var (user, expiry) = await repository.ReadAsync(cookie.Id, cookie.Hash);
        var grant = Require(await Grants(user.Id, cookie.Id), code);
        // 只有成功轮换的请求可以覆盖 Cookie，其他标签页沿用已有凭据。
        var token = RandomNumberGenerator.GetBytes(32);
        var rotated = await repository.RotateAsync(cookie.Id, cookie.Hash, SHA256.HashData(token));
        return (user, rotated ? $"{cookie.Id:N}.{Convert.ToHexString(token)}" : null, expiry, grant);
    }

    public Task Revoke(RefreshCookie? cookie, int? allForUser = null) =>
        repository.RevokeAsync(cookie?.Id, cookie?.Hash, allForUser);
}
