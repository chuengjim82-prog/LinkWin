using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repo.Base.Basc;
using LinkWin.Serv.Base.Basc;

namespace LinkWin.Service.Tests;

public class CodexServiceTests
{
    private sealed class Store(string? result) : ICodexRepository
    {
        public List<(string Code, CancellationToken Token)> Calls { get; } = [];

        public Task<string?> GenerateAsync(string code, CancellationToken ct = default)
        {
            Calls.Add((code, ct));
            return Task.FromResult(result);
        }

        public Task<Codex?> GetAsync(int id, CancellationToken ct) => throw new NotSupportedException();
        public Task<(long total, List<Codex> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct) => throw new NotSupportedException();
        public Task<int> InsertAsync(Codex entity) => throw new NotSupportedException();
        public Task<int> UpdateAsync(Codex entity, Codex? before) => throw new NotSupportedException();
        public Task<int> SoftDeleteAsync(int id) => throw new NotSupportedException();
    }

    [Fact]
    public async Task GeneratesOnceAndReturnsNumberUnchanged()
    {
        using var source = new CancellationTokenSource();
        var store = new Store("SO-00001");
        Assert.Equal("SO-00001", await new CodexService(store).GenerateAsync(" SO ", source.Token));
        Assert.Equal(("SO", source.Token), Assert.Single(store.Calls));
    }

    [Fact]
    public async Task InvalidCodesDoNotConsumeNumbers()
    {
        var store = new Store(null);
        var service = new CodexService(store);
        await Assert.ThrowsAsync<BusinessException>(() => service.GenerateAsync(" "));
        await Assert.ThrowsAsync<BusinessException>(() => service.GenerateAsync(new string('A', 51)));
        Assert.Empty(store.Calls);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    public async Task RejectsMissingNumberWithoutRetry(string? result)
    {
        var store = new Store(result);
        await Assert.ThrowsAsync<BusinessException>(() => new CodexService(store).GenerateAsync("SO"));
        Assert.Single(store.Calls);
    }
}
