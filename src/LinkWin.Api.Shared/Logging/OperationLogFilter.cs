using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.AspNetCore.Mvc;
using LinkWin.Api.Shared.Dtos;

namespace LinkWin.Api.Shared.Logging;

[AttributeUsage(AttributeTargets.Method)]
public sealed class OperationLogAttribute(string module, string name, string? type = null) : Attribute
{
    public string Module => module;
    public string Name => name;
    public string? Type => type;
}

public sealed class OperationLogFilter : IAsyncActionFilter, IAsyncResultFilter, IOrderedFilter
{
    public int Order => int.MinValue;
    public async Task OnActionExecutionAsync(ActionExecutingContext ctx, ActionExecutionDelegate next)
    {
        var result = await next();
        if (result.Result is ObjectResult { Value: int or long } value)
            ctx.HttpContext.Items["log.id"] = value.Value;
    }

    public async Task OnResultExecutionAsync(ResultExecutingContext ctx, ResultExecutionDelegate next)
    {
        var result = await next();
        if (result.Result is ObjectResult {Value: ApiResult body})
            ctx.HttpContext.Items["log.code"] = body.Code;
    }
}
