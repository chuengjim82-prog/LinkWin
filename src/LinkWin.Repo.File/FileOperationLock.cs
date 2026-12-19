using LinkWin.Core.Dtos;

namespace LinkWin.Repo.File;

internal static class FileOperationLock
{
    // 按上传会话或文件编号互斥，限制锁连接总数，给短事务保留连接。
    private static readonly SemaphoreSlim LockSlots = new(8, 8);

    internal static async Task<T> RunAsync<T>(IFreeSql db, string resourceName, Func<Task<T>> action, CancellationToken ct)
    {
        await LockSlots.WaitAsync(ct);
        try
        {
            using var lease = await db.Ado.MasterPool.GetAsync(ct);
            var connection = lease.Value;
            await using var command = connection.CreateCommand();
            var resource = command.CreateParameter();
            resource.ParameterName = "@resource";
            resource.Value = resourceName;
            command.Parameters.Add(resource);
            command.CommandText = """
                DECLARE @result int;
                EXEC @result = sys.sp_getapplock @Resource=@resource, @LockMode='Exclusive',
                    @LockOwner='Session', @LockTimeout=5000;
                SELECT @result;
                """;
            int status;
            try { status = (int)(await command.ExecuteScalarAsync(ct))!; }
            catch
            {
                // 命令取消时可能已取得锁，不能把未知锁状态的会话直接归还。
                await connection.CloseAsync();
                throw;
            }
            if (status < 0) throw new BusinessException("文件正在处理中，请稍后重试", ApiCodes.Conflict);
            try
            {
                ct.ThrowIfCancellationRequested();
                return await action();
            }
            finally
            {
                command.CommandText = """
                    DECLARE @result int;
                    EXEC @result = sys.sp_releaseapplock @Resource=@resource, @LockOwner='Session';
                    SELECT @result;
                    """;
                try
                {
                    if ((int)(await command.ExecuteScalarAsync())! < 0) await connection.CloseAsync();
                }
                catch
                {
                    await connection.CloseAsync();
                    throw;
                }
            }
        }
        finally { LockSlots.Release(); }
    }
}
