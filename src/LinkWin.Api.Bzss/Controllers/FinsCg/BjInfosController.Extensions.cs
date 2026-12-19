using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.FinsCg;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Bzss.Controllers.FinsCg;

public partial class BjInfosController
{
    /// <summary>按组合条件分页查询采购报价。批量单号放在请求体中，原 GET 列表保持兼容。</summary>
    /// <param name="q">所有筛选条件均可省略，不同条件取交集。</param>
    /// <returns>与 GET 相同的总数和当页记录。非法条件返回业务码 400。</returns>
    [HttpPost("search")]
    public Task<PagedResult<BjInfoDto>> Search([FromBody] BjInfoSearchDto q) => _svc.SearchAsync(q, HttpContext.RequestAborted);
}
