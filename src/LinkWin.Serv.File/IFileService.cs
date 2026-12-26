using LinkWin.Dtos.File;
using LinkWin.Ent.File;

namespace LinkWin.Serv.File;

public interface IFileService
{
    Task<PagedResult<FileDto>> PageAsync(FileQueryDto query, CancellationToken ct = default);
    Task<FileDto?> GetAsync(long id, CancellationToken ct = default);
    Task<string> GetUrlAsync(long id, CancellationToken ct = default);
    Task<int> UploadAvatarAsync(Stream content, CancellationToken ct);
    Task<(Stream Content, string ContentType)> OpenAvatarAsync(int id, CancellationToken ct);
    Task<UploadResultDto> UploadAsync(UploadFileDto meta, string originalName, string? contentType, Stream content, CancellationToken ct = default);
    Task<(FileForm file, Bucket bucket, string objectKey)> OpenAsync(long id, CancellationToken ct = default);
    Task DeleteAsync(long id, DeleteFileDto dto, CancellationToken ct = default);
    Task<bool> ProcessDeleteAsync(long id, CancellationToken ct);
}
