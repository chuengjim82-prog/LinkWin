namespace LinkWin.Serv.File;

public class StorageOptions
{
    public string Root { get; set; } = "storage";

    /// <summary>键是 tb_File_Bucket.BucketName。未出现的桶使用本地目录。</summary>
    public Dictionary<string, StorageProviderOptions> Providers { get; set; } = new(StringComparer.OrdinalIgnoreCase);
}
