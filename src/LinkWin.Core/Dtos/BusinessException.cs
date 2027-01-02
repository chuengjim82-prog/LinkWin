namespace LinkWin.Core.Dtos;

public class BusinessException : Exception
{
    public int Code { get; }
    public BackendMessage? Resource { get; }
    public BusinessException(BackendMessage resource, int code = ApiCodes.BadRequest)
        : this(resource.Format(), code) => Resource = resource;
    public BusinessException(string message, int code = ApiCodes.BadRequest) : base(message)
    {
        Code = code;
        Resource = MessageKeys.FromOriginal(message);
    }
}
