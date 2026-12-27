using LinkWin.Api.Base.Infrastructure;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repo.Base.Auth;

namespace LinkWin.IntegrationTests;

public class SessionRepositoryTests
{
    [Fact]
    public async Task MissingAppGrantDoesNotRotateCookie()
    {
        var repository = new Sessions();
        var sessions = new SsoSessions(repository);
        await Assert.ThrowsAsync<BusinessException>(() => sessions.Refresh(repository.Cookie, "BZSS"));
        Assert.Null(repository.RotatedHash);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task RefreshOnlyReturnsCookieForSuccessfulRotation(bool rotated)
    {
        var repository = new Sessions { Rotated = rotated };
        var sessions = new SsoSessions(repository);
        var result = await sessions.Refresh(repository.Cookie, "BASE");

        Assert.Equal(repository.Expiry, result.Expiry);
        Assert.Equal(42, result.User.Id);
        Assert.Equal(1, result.Grant.Id);
        Assert.Equal(7, result.Grant.AvatarId);
        Assert.True(result.Grant.AppAdmin);
        Assert.NotNull(repository.RotatedHash);
        if (!rotated)
        {
            Assert.Null(result.Cookie);
            return;
        }

        var cookie = Assert.IsType<RefreshCookie>(SsoSessions.Parse(result.Cookie));
        Assert.Equal(repository.Cookie.Id, cookie.Id);
        Assert.Equal(repository.RotatedHash, cookie.Hash);
    }

    private sealed class Sessions : ISessionRepository
    {
        public RefreshCookie Cookie { get; } = new(Guid.NewGuid(), new byte[32]);
        public DateTime Expiry { get; } = DateTime.UtcNow.AddHours(1);
        public bool Rotated { get; init; }
        public byte[]? RotatedHash { get; private set; }

        public Task<(User User, DateTime Expiry)> ReadAsync(Guid id, byte[] hash)
        {
            Assert.Equal(Cookie.Id, id);
            Assert.Equal(Cookie.Hash, hash);
            return Task.FromResult((new User { Id = 42 }, Expiry));
        }

        public Task<List<SessionGrant>> GrantsAsync(int userId, Guid? session, bool includeLinkedApps)
        {
            Assert.Equal(42, userId);
            Assert.Equal(Cookie.Id, session);
            Assert.False(includeLinkedApps);
            return Task.FromResult<List<SessionGrant>>(
                [new("BASE", "Base", false, 1, null, null, 0, true, 7)]);
        }

        public Task<bool> RotateAsync(Guid id, byte[] hash, byte[] newHash)
        {
            Assert.Equal(Cookie.Id, id);
            Assert.Equal(Cookie.Hash, hash);
            RotatedHash = newHash;
            return Task.FromResult(Rotated);
        }

        public Task CreateAsync(User user, Guid id, Guid? priorId, byte[]? priorHash, byte[] newHash) =>
            throw new NotSupportedException();

        public Task RevokeAsync(Guid? id, byte[]? hash, int? allForUser) =>
            throw new NotSupportedException();
    }
}
