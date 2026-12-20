using System.Data.Common;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Serv.Bzss.Base;

namespace LinkWin.IntegrationTests;

public class FeeItemXServiceTests
{
    [Fact]
    public async Task OptionalServiceCanBeAssignedAndCleared()
    {
        var repo = new MemoryRepository();
        var service = new FeeItemXService(repo);
        var id = await service.CreateAsync(new() { ServKindId = 1, FeeItemId = 8 });
        Assert.Equal(0L, repo.Saved!.ServItemId);
        await service.UpdateAsync(id, new() { ServKindId = 1, ServItemId = 9, FeeItemId = 8 });
        Assert.Equal(9L, repo.Saved.ServItemId);
        await service.UpdateAsync(id, new() { ServKindId = 1, ServItemId = 0, FeeItemId = 8 });
        Assert.Equal(0L, repo.Saved.ServItemId);
    }

    [Theory]
    [InlineData(-1)]
    [InlineData(2147483648L)]
    [InlineData(10)] // 其他业务类型
    [InlineData(11)] // 已停用
    [InlineData(12)] // 不存在
    public async Task InvalidServiceCannotBeAssigned(long serviceId)
    {
        var repo = new MemoryRepository();
        var service = new FeeItemXService(repo);
        await Assert.ThrowsAsync<BusinessException>(() => service.CreateAsync(
            new() { ServKindId = 1, ServItemId = serviceId, FeeItemId = 8 }));
        Assert.Null(repo.Saved);
    }

    [Fact]
    public async Task DuplicateCheckReceivesSelectedServiceBeforeWriting()
    {
        var repo = new MemoryRepository { DuplicateService = 9 };
        var service = new FeeItemXService(repo);
        await Assert.ThrowsAsync<BusinessException>(() => service.CreateAsync(
            new() { ServKindId = 1, ServItemId = 9, FeeItemId = 8 }));
        Assert.Null(repo.Saved);
        await service.CreateAsync(new() { ServKindId = 1, FeeItemId = 8 });
        Assert.Equal(0L, repo.Saved!.ServItemId);
    }

    [Fact]
    public async Task BatchUsesCommonScopeAndSettings()
    {
        var repo = new MemoryRepository();
        var ids = await new FeeItemXService(repo).CreateBatchAsync(new()
            { ServKindId = 1, ServItemId = 9, FeeItemIds = [8, 7], SortIndex = 4, Remark = " 示例 " });
        Assert.Equal(new[] { 1, 2 }, ids);
        Assert.Equal(new[] { 8, 7 }, repo.Rows.Select(x => x.FeeItemId));
        Assert.All(repo.Rows, row => Assert.Equal((1, 0, 9L, (byte)4, "示例"),
            (row.ServKindId, row.ServTypeId, row.ServItemId, row.SortIndex, row.Remark)));
    }

    [Theory]
    [InlineData(8)]
    [InlineData(99)]
    [InlineData(0)]
    public async Task InvalidBatchRejectedBeforeFirstInsert(int second)
    {
        var repo = new MemoryRepository();
        await Assert.ThrowsAsync<BusinessException>(() => new FeeItemXService(repo).CreateBatchAsync(
            new() { ServKindId = 1, FeeItemIds = [8, second] }));
        Assert.Empty(repo.Rows);
    }

    private sealed class MemoryRepository : IFeeItemXRepository
    {
        public List<FeeItemX> Rows { get; } = [];
        public FeeItemX? Saved { get; private set; }
        public long? DuplicateService { get; init; }
        public Task<T> RunAsync<T>(Func<DbTransaction, Task<T>> work) => work(null!);
        public Task<FeeItemX?> LockAsync(int id, DbTransaction tx) => Task.FromResult(Saved);
        public Task<(Serv1Kind?, Serv2Type?, Serv4Item?, List<FeeItem>)> LockReferencesAsync(
            int kindId, int typeId, int serviceId, int[] feeIds, DbTransaction tx)
        {
            var item = serviceId is 0 or 12 ? null : new Serv4Item
                { Id = serviceId, ServKindId = serviceId == 10 ? 2 : kindId, IsActived = serviceId != 11 };
            return Task.FromResult<(Serv1Kind?, Serv2Type?, Serv4Item?, List<FeeItem>)>((
                new() { Id = kindId, IsActived = true }, null, item, feeIds.Select(id => new FeeItem { Id = id, IsActived = id != 99 }).ToList()));
        }
        public Task<bool> ExistsAsync(FeeItemX row, int[] feeIds, DbTransaction tx) =>
            Task.FromResult(row.ServItemId == DuplicateService);
        public Task PersistAsync(FeeItemX row, DbTransaction tx)
        {
            Rows.Add(row);
            row.Id = Rows.Count;
            Saved = row;
            return Task.CompletedTask;
        }
        public Task<FeeItemX?> GetAsync(int id, CancellationToken ct = default) => throw new NotSupportedException();
        public Task<int> SoftDeleteAsync(int id) => throw new NotSupportedException();
        public Task<(long, List<FeeItemX>)> PageAsync(int page, int size, string? keyword, int? servKindId,
            int? servTypeId, long? servItemId = null, CancellationToken ct = default) => throw new NotSupportedException();
    }
}
