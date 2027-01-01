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
    public async Task AFeeCanOnlyBeLinkedOncePerBusinessKind()
    {
        var repo = new MemoryRepository();
        var service = new FeeItemXService(repo);
        var id = await service.CreateAsync(new() { ServKindId = 1, ServItemId = 9, FeeItemId = 8 });
        await Assert.ThrowsAsync<BusinessException>(() =>
            service.CreateAsync(new() { ServKindId = 1, FeeItemId = 8 }));
        await Assert.ThrowsAsync<BusinessException>(() =>
            service.CreateBatchAsync(new() { ServKindId = 1, FeeItemIds = [7, 8] }));
        Assert.Single(repo.Rows);
        await service.CreateAsync(new() { ServKindId = 2, FeeItemId = 8 });
        await Assert.ThrowsAsync<BusinessException>(() =>
            service.UpdateAsync(id, new() { ServKindId = 2, FeeItemId = 8 }));
        Assert.Equal(1, repo.Rows[0].ServKindId);
    }

    [Fact]
    public async Task BatchSharesScopeButCopiesSortByFeeIdInSelectionOrder()
    {
        var repo = new MemoryRepository();
        repo.FeeSorts[7] = 255;
        repo.FeeSorts[8] = 0;
        var ids = await new FeeItemXService(repo).CreateBatchAsync(new()
            { ServKindId = 1, ServItemId = 9, FeeItemIds = [8, 7], Remark = " 示例 " });
        Assert.Equal(new[] { 1, 2 }, ids);
        Assert.Equal(new[] { 8, 7 }, repo.Rows.Select(x => x.FeeItemId));
        Assert.Equal(new byte[] { 0, 255 }, repo.Rows.Select(x => x.SortIndex));
        Assert.All(repo.Rows, row => Assert.Equal((1, true, 9L, "示例"),
            (row.ServKindId, row.IsCommon, row.ServItemId, row.Remark)));
    }

    [Fact]
    public async Task SingleSelectionCopiesSortAndEditUsesManualSort()
    {
        var repo = new MemoryRepository();
        repo.FeeSorts[7] = 34;
        var service = new FeeItemXService(repo);
        var id = Assert.Single(await service.CreateBatchAsync(new() { ServKindId = 1, FeeItemIds = [7] }));
        Assert.Equal((byte)34, repo.Saved!.SortIndex);
        await service.UpdateAsync(id, new() { ServKindId = 1, FeeItemId = 7, SortIndex = 5 });
        Assert.Equal((byte)5, repo.Saved.SortIndex);
    }

    [Theory]
    [InlineData(-1)]
    [InlineData(256)]
    public async Task BatchRejectsOutOfRangeSortBeforeFirstInsert(int sortIndex)
    {
        var repo = new MemoryRepository();
        repo.FeeSorts[8] = sortIndex;
        await Assert.ThrowsAsync<BusinessException>(() => new FeeItemXService(repo).CreateBatchAsync(
            new() { ServKindId = 1, FeeItemIds = [7, 8] }));
        Assert.Empty(repo.Rows);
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
        public Dictionary<int, int> FeeSorts { get; } = [];
        public List<FeeItemX> Rows { get; } = [];
        public FeeItemX? Saved { get; private set; }
        public Task<T> RunAsync<T>(Func<DbTransaction, Task<T>> work) => work(null!);
        public Task<Dictionary<int, int[]>> TypeIdsAsync(int[] ids, CancellationToken ct = default) =>
            throw new NotSupportedException();
        public Task<(FeeItemX?, List<FeeItemXs>)> LockAsync(int id, DbTransaction tx) =>
            Task.FromResult((Rows.SingleOrDefault(x => x.Id == id), new List<FeeItemXs>()));
        public Task<(Serv1Kind?, List<Serv2Type>, Serv4Item?, List<FeeItem>)> LockReferencesAsync(
            int kindId, int[] typeIds, int serviceId, int[] feeIds, DbTransaction tx)
        {
            var item = serviceId is 0 or 12 ? null : new Serv4Item
                { Id = serviceId, ServKindId = serviceId == 10 ? 2 : kindId, IsActived = serviceId != 11 };
            return Task.FromResult<(Serv1Kind?, List<Serv2Type>, Serv4Item?, List<FeeItem>)>((
                new() { Id = kindId, IsActived = true }, [], item, feeIds.Order().Select(id => new FeeItem
                    { Id = id, IsActived = id != 99, SortIndex = FeeSorts.GetValueOrDefault(id) }).ToList()));
        }
        public Task<bool> ExistsAsync(int servKindId, int[] feeIds, int excludeId, DbTransaction tx) =>
            Task.FromResult(Rows.Any(x => x.Id != excludeId && x.ServKindId == servKindId && feeIds.Contains(x.FeeItemId)));
        public Task<Action> PersistAsync(FeeItemX row, List<FeeItemXs> previous, int[] typeIds, DbTransaction tx)
        {
            if (row.Id == 0)
            {
                Rows.Add(row);
                row.Id = Rows.Count;
            }
            Saved = row;
            return Task.FromResult<Action>(() => { });
        }
        public Task<FeeItemX?> GetAsync(int id, CancellationToken ct = default) => throw new NotSupportedException();
        public Task<int> SoftDeleteAsync(int id) => throw new NotSupportedException();
        public Task<(long, List<FeeItemX>)> PageAsync(int page, int size, string? keyword, int? servKindId,
            int? servTypeId, long? servItemId = null, CancellationToken ct = default) => throw new NotSupportedException();
    }
}
