namespace LinkWin.Serv.Docs.Doc;

public interface IRecognitionSource
{
    int AppId { get; }
    int UserId { get; }
    string? NickName { get; }
    Task<(string Type, System.Text.Json.JsonElement Data, string Action)> OrderAsync(string source, int businessId, int attachmentId, int fileId, CancellationToken ct);
    Task<byte[]> ReadAsync(int fileId, CancellationToken ct);
    Task<string> VerifyAsync(string source, int businessId, int attachmentId, int fileId, CancellationToken ct);
}
