using LinkWin.Serv.File;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.File.Controllers;

[ApiController]
[Route("api/file/avatar")]
public sealed class AvatarController(IFileService files) : ControllerBase
{
    [HttpPost]
    [RequestSizeLimit(UserAvatar.MaxBytes + 64 * 1024)]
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
