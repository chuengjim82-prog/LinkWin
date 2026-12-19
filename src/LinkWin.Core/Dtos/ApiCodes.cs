namespace LinkWin.Core.Dtos;

public static class ApiCodes
{
    public const int Success = 0;
    public const int BadRequest = 400;
    public const int Unauthorized = 401;
    public const int Forbidden = 403;
    public const int NotFound = 404;
    public const int Conflict = 409;
    public const int TooManyRequests = 429;
    public const int ClientClosedRequest = 499;
    public const int ServerError = 500;
    public const int BadGateway = 502;

    /// <summary>会话已失效，客户端应直接跳转登录。</summary>
    public const int SessionInvalidated = 4011;
}
