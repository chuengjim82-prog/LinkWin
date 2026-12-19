using LinkWin.Dtos.File;

namespace LinkWin.Serv.File;

public interface IChunkedUploadService
{
    Task<InitiateUploadResultDto> InitiateAsync(InitiateUploadDto request, CancellationToken ct = default);
    Task<UploadChunkResultDto> UploadChunkAsync(string sessionKey, int partNumber, Stream content, long chunkSize, CancellationToken ct = default);
    Task<UploadStatusDto> GetStatusAsync(string sessionKey, CancellationToken ct = default);
    Task<CompleteUploadResultDto> CompleteAsync(string sessionKey, CancellationToken ct = default);
    Task AbortAsync(string sessionKey, CancellationToken ct = default);
    Task<bool> CleanupExpiredAsync(string sessionKey, DateTime cutoff, CancellationToken ct);
}
