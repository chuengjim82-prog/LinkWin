using LinkWin.Serv.File;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.File.Controllers;

[ApiController]
[Route("api/file/avatar")]
public sealed class AvatarController(IFileService files) : ControllerBase
{
    private const int MaxRequestBytes = UserAvatar.MaxBytes + 64 * 1024;

    [HttpPost]
    [RequestSizeLimit(MaxRequestBytes)]
    // 头像在模型绑定时就会被缓冲。只对此接口避免超过默认 64 KB 后写入 IIS 临时目录。
    [RequestFormLimits(MemoryBufferThreshold = MaxRequestBytes, MultipartBodyLengthLimit = UserAvatar.MaxBytes)]
    public async Task<int> Upload(IFormFile file, CancellationToken ct)
    {
        await using var stream = file.OpenReadStream();
        return await files.UploadAvatarAsync(stream, ct);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> Get(int id, CancellationToken ct)
    {
        var (content, type) = await files.OpenAvatarAsync(id, ct);
        Response.Headers.CacheControl = "private, no-store";
        Response.Headers.XContentTypeOptions = "nosniff";
        return File(content, type);
    }
}
