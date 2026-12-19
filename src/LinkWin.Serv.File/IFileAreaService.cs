using LinkWin.Dtos.File;

namespace LinkWin.Serv.File;

public interface IFileAreaService
{
    Task<PagedResult<FileAreaDto>> PageAsync(PagedQuery query, CancellationToken ct = default);
    Task<int> CreateAsync(FileAreaSaveDto dto);
    Task UpdateAsync(int id, FileAreaSaveDto dto);
    Task SoftDeleteAsync(int id);
}
