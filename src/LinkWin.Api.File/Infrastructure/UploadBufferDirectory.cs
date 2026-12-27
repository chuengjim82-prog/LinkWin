namespace LinkWin.Api.File.Infrastructure;

public static class UploadBufferDirectory
{
    // ASP.NET Core 首次解析大文件时会缓存临时目录，必须在接收请求前配置。
    public static void Configure(string storageRoot, ILogger logger)
    {
        const string key = "ASPNETCORE_TEMP";
        var configured = Environment.GetEnvironmentVariable(key);
        var folder = string.IsNullOrWhiteSpace(configured)
            ? Path.Combine(storageRoot, ".upload-temp")
            : configured;
        try
        {
            var path = Directory.CreateDirectory(folder).FullName;
            // 缓冲流在请求结束时删除，检查创建、读写和删除权限。
            using (var probe = new FileStream(Path.Combine(path, Path.GetRandomFileName()),
                       FileMode.CreateNew, FileAccess.ReadWrite, FileShare.None, 1, FileOptions.DeleteOnClose))
            {
                probe.WriteByte(0);
            }
            Environment.SetEnvironmentVariable(key, path, EnvironmentVariableTarget.Process);
            logger.LogInformation("附件上传临时目录已就绪: {Directory}", path);
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or ArgumentException or NotSupportedException)
        {
            // 不阻断下载和其他不需要磁盘缓冲的接口。
            logger.LogError(ex, "附件上传临时目录不可用: {Directory}，请检查文件服务运行账号的修改权限或配置 ASPNETCORE_TEMP", folder);
        }
    }
}
