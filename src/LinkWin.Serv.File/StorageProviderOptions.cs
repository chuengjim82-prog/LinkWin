namespace LinkWin.Serv.File;

public class StorageProviderOptions
{
    /// <summary>Aliyun、Tencent 或 Local。</summary>
    public string? Kind { get; set; }

    public string? Endpoint { get; set; }
    public string? Region { get; set; }
    public string? Bucket { get; set; }
    public string? AccessKeyId { get; set; }
    public string? AccessKeySecret { get; set; }
    public string? SecretId { get; set; }
    public string? SecretKey { get; set; }
    public bool EnableHttps { get; set; } = true;
}
