namespace LinkWin.Core.Dtos;

public class BusinessException : Exception
{
    public int Code { get; }
    public BusinessException(string message, int code = ApiCodes.BadRequest) : base(message) { Code = code; }
}
