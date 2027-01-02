using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Api.Shared.Services;
using LinkWin.Core.Dtos;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using LinkWin.Api.Shared.Dtos;

namespace LinkWin.Api.Shared.Filters;

/// <summary>
/// 统一响应包装：把 Controller 的返回值套进 ApiResult { code, message, data, traceId }。
/// - 普通对象返回值 → code:0
/// - 无返回值 action（void/Task）→ code:0 + data:null
/// - ProblemDetails / 验证失败 → 按其状态码作为业务 code（HTTP 仍 200，与 BusinessException 一致）
/// - 已是 ApiResult 的不再二次包装
/// - 文件下载原样返回
/// </summary>
public class ApiResultFilter : IAsyncResultFilter
{
    public async Task OnResultExecutionAsync(ResultExecutingContext context, ResultExecutionDelegate next)
    {
        var http = context.HttpContext;
        var traceId = http.TraceIdentifier;
        var localized = http.RequestServices?.GetService<LanguageContext>() != null;
        Task<string> SuccessAsync() => localized && http.User.Identity?.IsAuthenticated == true &&
            !HttpMethods.IsGet(http.Request.Method) && !HttpMethods.IsHead(http.Request.Method)
                ? BackendMessages.ResolveAsync(http, MessageKeys.Success)
                : Task.FromResult("OK");

        switch (context.Result)
        {
            // 已经是 ApiResult，放行
            case ObjectResult { Value: ApiResult result }:
                if (string.IsNullOrEmpty(result.TraceId)) result.TraceId = traceId;
                break;

            // 验证失败 / ProblemDetails：按其状态码作为业务 code，Message 取首条字段错误
            case ObjectResult { Value: ValidationProblemDetails vpd }:
                if (localized && !context.ModelState.IsValid)
                {
                    var invalid = await BackendMessages.ResolveAsync(http, MessageKeys.InvalidValue);
                    foreach (var (field, errors) in vpd.Errors)
                    {
                        for (var i = 0; i < errors.Length; i++)
                            errors[i] = MessageKeys.FromOriginal(errors[i]) is { } key
                                ? await BackendMessages.ResolveAsync(http, key) : invalid;
                    }
                    vpd.Title = await BackendMessages.ResolveAsync(http, MessageKeys.InvalidRequest);
                }
                context.Result = new ObjectResult(new ApiResult
                {
                    Code = vpd.Status ?? ApiCodes.BadRequest,
                    Message = FirstValidationMessage(vpd),
                    Data = vpd.Errors,
                    TraceId = traceId
                });
                break;

            case ObjectResult { Value: ProblemDetails pd }:
                context.Result = new ObjectResult(new ApiResult
                {
                    Code = pd.Status ?? ApiCodes.BadRequest,
                    Message = pd.Title ?? "请求无效",
                    Data = (pd as ValidationProblemDetails)?.Errors,
                    TraceId = traceId
                });
                break;

            // 普通对象返回值：包成 code:0
            case ObjectResult obj:
                context.Result = new ObjectResult(new ApiResult
                {
                    Code = ApiCodes.Success,
                    Message = await SuccessAsync(),
                    Data = obj.Value,
                    TraceId = traceId
                });
                break;

            // 无返回值 action（void / Task）：返回 code:0 + data:null
            case EmptyResult:
                context.Result = new ObjectResult(new ApiResult
                {
                    Code = ApiCodes.Success,
                    Message = await SuccessAsync(),
                    Data = null,
                    TraceId = traceId
                });
                break;

            case FileResult:
                break;
        }

        await next();
    }

    static string FirstValidationMessage(ValidationProblemDetails vpd)
    {
        foreach (var pair in vpd.Errors)
        {
            if (pair.Value is { Length: > 0 } errors && !string.IsNullOrWhiteSpace(errors[0]))
                return errors[0];
        }
        return vpd.Title ?? "请求无效";
    }
}
