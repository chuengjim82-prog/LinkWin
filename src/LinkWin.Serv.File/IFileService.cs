using LinkWin.Dtos.File;
using LinkWin.Ent.File;

namespace LinkWin.Serv.File;

public interface IFileService
{
    Task<PagedResult<FileDto>> PageAsync(FileQueryDto query, CancellationToken ct = default);
    Task<FileDto?> GetAsync(int id, CancellationToken ct = default);
    Task<string> GetUrlAsync(int id, CancellationToken ct = default);
    Task<int> UploadAvatarAsync(Stream content, CancellationToken ct);
    Task<(Stream Content, string ContentType)> OpenAvatarAsync(int id, CancellationToken ct);
    Task<UploadResultDto> UploadAsync(UploadFileDto meta, string originalName, string? contentType, Stream content, CancellationToken ct = default);
    Task<(FileForm file, Bucket bucket, string objectKey)> OpenAsync(int id, CancellationToken ct = default);
    Task DeleteAsync(int id, DeleteFileDto dto, CancellationToken ct = default);
    Task<bool> ProcessDeleteAsync(int id, CancellationToken ct);
}
