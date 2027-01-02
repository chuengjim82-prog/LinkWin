using System.Text.Json;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging;
using LinkWin.Api.Shared.Dtos;
using LinkWin.Api.Shared.Services;
using LinkWin.Core.Dtos;

namespace LinkWin.Api.Shared.Middlewares;

public class GlobalExceptionMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<GlobalExceptionMiddleware> _logger;

    // 与 MVC 管道（System.Text.Json 默认 camelCase）保持一致，
    // 否则异常响应 {Code,...} 与正常响应 {code,...} 大小写不一，前端拦截器会识别不了。
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    public GlobalExceptionMiddleware(RequestDelegate next, ILogger<GlobalExceptionMiddleware> logger)
    {
        _next = next; _logger = logger;
    }

    public async Task InvokeAsync(HttpContext ctx)
    {
        try
        {
            await _next(ctx);
        }
        catch (Exception ex) when (ctx.RequestAborted.IsCancellationRequested
                                   && (ex is IOException || ex.GetBaseException() is OperationCanceledException))
        {
            ctx.Items["log.code"] = ApiCodes.ClientClosedRequest;
            if (!ctx.Response.HasStarted) ctx.Response.StatusCode = StatusCodes.Status499ClientClosedRequest;
        }
        catch (Exception ex)
        {
            // 系统拒绝文件访问属于服务端故障。不能用 401 让用户重新登录或把本机路径返回给客户端。
            var (code, message) = ex is BusinessException business
                ? (business.Code, business.Message)
                : (ApiCodes.ServerError, "服务器内部错误");
            ctx.Items["log.code"] = code;
            if (ex is not BusinessException)
            {
                ctx.Items["log.exception"] = ex;
                _logger.LogError(ex, "Unhandled exception, TraceId {TraceId}", ctx.TraceIdentifier);
            }
            else
            {
                _logger.LogWarning(ex, "BusinessException {Code} {MessageKey} {Original}, TraceId {TraceId}",
                    code, ((BusinessException)ex).Resource?.Key, message, ctx.TraceIdentifier);
            }

            // 下载等响应已开始时交给宿主中止传输，避免在文件末尾追加 JSON。
            if (ctx.Response.HasStarted) throw;
            var resource = ex is BusinessException error ? error.Resource : MessageKeys.ServerError;
            if (resource != null) message = await BackendMessages.ResolveAsync(ctx, resource);
            ctx.Response.Clear();
            ctx.Response.StatusCode = code switch
            {
                ApiCodes.Unauthorized or ApiCodes.SessionInvalidated => StatusCodes.Status401Unauthorized,
                ApiCodes.Forbidden => StatusCodes.Status403Forbidden,
                ApiCodes.NotFound => StatusCodes.Status404NotFound,
                ApiCodes.Conflict => StatusCodes.Status409Conflict,
                ApiCodes.ServerError => StatusCodes.Status500InternalServerError,
                _ => StatusCodes.Status200OK
            };
            await ctx.Response.WriteAsJsonAsync(new ApiResult
            {
                Code = code, Message = message, TraceId = ctx.TraceIdentifier
            }, JsonOptions);
        }
    }
}
