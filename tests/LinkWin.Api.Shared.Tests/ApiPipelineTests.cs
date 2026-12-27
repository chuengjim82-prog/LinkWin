using System.Text.Json;
using LinkWin.Api.Shared.Dtos;
using LinkWin.Api.Shared.Filters;
using LinkWin.Api.Shared.Middlewares;
using LinkWin.Core.Dtos;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Abstractions;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.Logging.Abstractions;

namespace LinkWin.Api.Shared.Tests;

public class ApiPipelineTests
{
    private static async Task<IActionResult> Filter(IActionResult result)
    {
        var http = new DefaultHttpContext { TraceIdentifier = "test-trace" };
        var action = new ActionContext(http, new RouteData(), new ActionDescriptor());
        var ctx = new ResultExecutingContext(action, [], result, new object());
        var calls = 0;
        await new ApiResultFilter().OnResultExecutionAsync(ctx, () =>
        {
            calls++;
            return Task.FromResult(new ResultExecutedContext(action, ctx.Filters, ctx.Result, ctx.Controller));
        });
        Assert.Equal(1, calls);
        return ctx.Result;
    }

    [Fact]
    public async Task WrapsOnceAndPassesDownloadsThrough()
    {
        var result = Assert.IsType<ObjectResult>(await Filter(new ObjectResult(42)));
        var data = Assert.IsType<ApiResult>(result.Value);
        Assert.Equal(42, data.Data);
        Assert.Equal(ApiCodes.Success, data.Code);
        Assert.Equal("test-trace", data.TraceId);
        Assert.Same(result, await Filter(result));
        var file = new FileContentResult([1], "application/octet-stream");
        Assert.Same(file, await Filter(file));
    }

    [Fact]
    public async Task ValidationKeepsFieldErrorsAndTrace()
    {
        var problem = new ValidationProblemDetails(new Dictionary<string, string[]> { ["Name"] = ["必填"] });
        var result = Assert.IsType<ObjectResult>(await Filter(new ObjectResult(problem)));
        var data = Assert.IsType<ApiResult>(result.Value);
        Assert.Equal(ApiCodes.BadRequest, data.Code);
        Assert.Same(problem.Errors, data.Data);
        Assert.Equal("test-trace", data.TraceId);
    }

    [Fact]
    public async Task WrappedDatabaseCancellationIsNotAServerError()
    {
        var http = new DefaultHttpContext { RequestAborted = new CancellationToken(true) };
        await Invoke(http, new Exception("provider", new TaskCanceledException()));
        Assert.Equal(499, http.Response.StatusCode);
        Assert.False(http.Items.ContainsKey("log.exception"));
    }

    [Fact]
    public async Task FileAccessFailureIsLoggedWithoutExposingPathsOrExpiringTheSession()
    {
        var http = new DefaultHttpContext { TraceIdentifier = "upload-trace" };
        using var body = new MemoryStream();
        http.Response.Body = body;
        var error = new UnauthorizedAccessException("Access denied to private-temp-path");
        await Invoke(http, error);

        Assert.Equal(500, http.Response.StatusCode);
        Assert.Same(error, http.Items["log.exception"]);
        using var json = JsonDocument.Parse(body.ToArray());
        Assert.Equal(ApiCodes.ServerError, json.RootElement.GetProperty("code").GetInt32());
        Assert.Equal("upload-trace", json.RootElement.GetProperty("traceId").GetString());
        Assert.DoesNotContain("private-temp-path", json.RootElement.GetRawText());
    }

    [Theory]
    [InlineData(ApiCodes.Unauthorized, 401)]
    [InlineData(ApiCodes.NotFound, 404)]
    [InlineData(ApiCodes.Conflict, 409)]
    [InlineData(ApiCodes.SessionInvalidated, 401)]
    public async Task MapsBusinessErrors(int code, int status)
    {
        var http = new DefaultHttpContext();
        using var body = new MemoryStream();
        http.Response.Body = body;
        await Invoke(http, new BusinessException("test", code));
        Assert.Equal(status, http.Response.StatusCode);
        using var json = JsonDocument.Parse(body.ToArray());
        Assert.Equal(code, json.RootElement.GetProperty("code").GetInt32());
    }

    private static Task Invoke(HttpContext http, Exception error) =>
        new GlobalExceptionMiddleware(_ => throw error, NullLogger<GlobalExceptionMiddleware>.Instance).InvokeAsync(http);
}
