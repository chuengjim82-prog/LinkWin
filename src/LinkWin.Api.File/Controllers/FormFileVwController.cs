using Microsoft.AspNetCore.Mvc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.File;
using LinkWin.Serv.File;

namespace LinkWin.Api.File.Controllers;

/// <summary>文件列表视图 vw_File_FormFile。</summary>
[ApiController]
[Route("api/file/form-file-vw")]
public class FormFileVwController : ControllerBase
{
    private readonly IFileService _files;

    public FormFileVwController(IFileService files) => _files = files;

    [HttpGet]
    public Task<PagedResult<FileDto>> Page([FromQuery] FileQueryDto query) => _files.PageAsync(query, HttpContext.RequestAborted);

    [HttpGet("{id:long}")]
    public async Task<FileDto> Get(long id) =>
        await _files.GetAsync(id, HttpContext.RequestAborted) ?? throw new BusinessException("文件不存在", ApiCodes.NotFound);
}
