using LinkWin.Serv.File;

namespace LinkWin.Api.File.Services;

public class CurrentOperator : ICurrentOperator
{
    private readonly IHttpContextAccessor _accessor;

    public CurrentOperator(IHttpContextAccessor accessor) => _accessor = accessor;

    public long UserId => long.TryParse(_accessor.HttpContext?.User.FindFirst("sub")?.Value, out var id) ? id : 0;

    public string UserNic => _accessor.HttpContext?.User.FindFirst("nic")?.Value ?? "";
}
