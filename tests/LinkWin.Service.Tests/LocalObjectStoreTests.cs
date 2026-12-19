using LinkWin.Core.Dtos;
using LinkWin.Serv.File;

namespace LinkWin.Service.Tests;

public class LocalObjectStoreTests : IDisposable
{
    private readonly DirectoryInfo root = Directory.CreateTempSubdirectory("LinkWinStore-");
    private const string Key = "area/order/1/demo.txt";

    [Fact]
    public async Task CombinesInPartOrderAndDeletesIdempotently()
    {
        var store = new LocalObjectStore(root.FullName);
        var id = await store.BeginMultipartAsync("test", Key);
        var second = await store.SavePartAsync("test", Key, id, 2, new MemoryStream([3]));
        var first = await store.SavePartAsync("test", Key, id, 1, new MemoryStream([1, 2]));
        await store.CompleteMultipartAsync("test", Key, id, [new(2, second), new(1, first)]);
        await using (var stream = await store.OpenReadAsync("test", Key))
        {
            using var bytes = new MemoryStream();
            await stream.CopyToAsync(bytes);
            Assert.Equal(new byte[] { 1, 2, 3 }, bytes.ToArray());
        }
        await store.DeleteAsync("test", Key);
        await store.DeleteAsync("test", Key);
        Assert.False(await store.ExistsAsync("test", Key));
    }

    [Fact]
    public async Task FailedMergePreservesPartsUntilAbort()
    {
        var store = new LocalObjectStore(root.FullName);
        var id = await store.BeginMultipartAsync("test", Key);
        await store.SavePartAsync("test", Key, id, 1, new MemoryStream([1]));
        await Assert.ThrowsAsync<BusinessException>(() =>
            store.CompleteMultipartAsync("test", Key, id, [new(1, "invalid")]));
        Assert.False(await store.ExistsAsync("test", Key));
        await Assert.ThrowsAsync<BusinessException>(() => store.AbortMultipartAsync("test", Key, ""));
        var path = Path.Combine(root.FullName, ".multipart", id);
        Assert.True(Directory.Exists(path));
        await store.AbortMultipartAsync("test", Key, id);
        Assert.False(Directory.Exists(path));
    }

    public void Dispose() => root.Delete(true);
}
