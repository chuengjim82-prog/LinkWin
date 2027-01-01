using Microsoft.AspNetCore.Mvc;
using LinkWin.Dtos.File;
using LinkWin.Serv.File;

namespace LinkWin.Api.File.Controllers;

[ApiController]
[Route("api/file/file")]
public class FileController : ControllerBase
{
    private readonly IFileService _files;
    private readonly IObjectStore _store;

    public FileController(IFileService files, IObjectStore store)
    {
        _files = files;
        _store = store;
    }

    [HttpGet("{id:int}")]
    public async Task<FileDto> Get(int id) =>
        await _files.GetAsync(id, HttpContext.RequestAborted) ?? throw new BusinessException("文件不存在", ApiCodes.NotFound);

    [HttpGet("{id:int}/url")]
    public Task<string> Address(int id) => _files.GetUrlAsync(id, HttpContext.RequestAborted);

    [HttpGet("{id:int}/content")]
    public async Task<IActionResult> Content(int id, CancellationToken ct)
    {
        var (file, bucket, objectKey) = await _files.OpenAsync(id, HttpContext.RequestAborted);
        var stream = await _store.OpenContentAsync(bucket.BucketName!, objectKey, file.FileSize, ct);
        return File(stream, string.IsNullOrWhiteSpace(file.FileType) ? "application/octet-stream" : file.FileType, file.FileNameO);
    }

    [HttpPost("upload")]
    [RequestSizeLimit(128 * 1024 * 1024)]
    public async Task<UploadResultDto> Upload([FromForm] UploadFileDto meta, IFormFile? file, CancellationToken ct)
    {
        if (file == null || file.Length == 0) throw new BusinessException("上传的文件不能为空");
        await using var stream = file.OpenReadStream();
        return await _files.UploadAsync(meta, file.FileName, file.ContentType, stream, ct);
    }

    [HttpPost("{id:int}/delete")]
    public Task Delete(int id, [FromBody] DeleteFileDto dto) => _files.DeleteAsync(id, dto);
}
