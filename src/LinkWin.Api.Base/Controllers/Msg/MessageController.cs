using LinkWin.Api.Base.Infrastructure;
using LinkWin.Dtos.Base.Msg;
using LinkWin.Serv.Base.Msg;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Base.Controllers.Msg;

[ApiController, Route("api/msg/message"), Authorize]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public sealed class MessageController(IMessageService service) : ControllerBase
{
    AppGrant Current => SsoSessions.Require((List<AppGrant>)HttpContext.Items["grants"]!, User.FindFirst("app")!.Value);

    [HttpGet]
    public Task<object> Inbox(string filter = "all", int page = 1, int size = 20) =>
        service.Inbox(Current.Id, filter, page, size, HttpContext.RequestAborted);

    [HttpGet("unread-count")]
    public Task<object> UnreadCount() => service.Inbox(Current.Id, "count", 1, 1, HttpContext.RequestAborted);

    [HttpPost("{id:int}/read")]
    public Task<bool> Read(int id) => service.Change(Current.Id, id, "read", HttpContext.RequestAborted);

    [HttpPost("read-all")]
    public Task<bool> ReadAll() => service.Change(Current.Id, 0, "read-all", HttpContext.RequestAborted);

    [HttpPost("{id:int}/handle")]
    public Task<bool> Handle(int id) => service.Change(Current.Id, id, "handle", HttpContext.RequestAborted);

    [HttpPost("{id:int}/delete")]
    public Task<bool> Delete(int id) => service.Change(Current.Id, id, "delete", HttpContext.RequestAborted);

    [HttpPost("send"), Authorize(Policy = "MessageAdmin")]
    public Task<int> Send(MessageSend input) => service.Send(input, HttpContext.RequestAborted);
}
