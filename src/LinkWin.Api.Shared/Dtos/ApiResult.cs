using System.Text.Json.Serialization;
using LinkWin.Core.Dtos;
namespace LinkWin.Api.Shared.Dtos;

public class ApiResult
{
    public int Code { get; set; }
    public string Message { get; set; } = "";
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public string? MessageKey { get; set; }
    public object? Data { get; set; }
    public string TraceId { get; set; } = "";

    public static ApiResult Ok(object? data = null) => new() { Code = ApiCodes.Success, Message = "OK", Data = data };
    public static ApiResult Fail(int code, string message) => new() { Code = code, Message = message };
}
