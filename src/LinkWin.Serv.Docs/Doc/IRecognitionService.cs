using LinkWin.Dtos.Docs.Doc;

namespace LinkWin.Serv.Docs.Doc;

public interface IRecognitionService
{
    Task<int> CreateAsync(RecognitionCreateDto input, CancellationToken ct);
    Task<RecognitionDto> GetAsync(int id, CancellationToken ct);
    Task<RecognitionDto> LatestAsync(string sourceType, int businessId, int attachmentId, CancellationToken ct, int? successFileId = null);
    Task<int> ApplyAsync(int id, ApplyRecognition input, CancellationToken ct);
    Task<int> RetryAsync(int id, Guid requestId, CancellationToken ct);
}
