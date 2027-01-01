using LinkWin.Dtos.Bzss.Order;
using LinkWin.Serv.Bzss.Order;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Bzss.Controllers.Order;

[Authorize]
[ApiController]
[Route("api/order/sea-order")]
public class SeaOrderController(ISeaOrderService service) : ControllerBase
{
    [HttpGet("options")]
    public Task<object> Options() => service.Options(HttpContext.RequestAborted);

    [HttpGet("broker-codes")]
    public Task<object> BrokerCodes(int consigneeId, int custPortId) =>
        service.BrokerCodes(consigneeId, custPortId, HttpContext.RequestAborted);

    [HttpPost("search")]
    public Task<object> Search(SeaSearch query) => service.Search(query, HttpContext.RequestAborted);

    [HttpGet("{id:int}")]
    public Task<object> Get(int id) => service.Detail(id, HttpContext.RequestAborted);

    [HttpPost("command")]
    public async Task<int> Execute(SeaCommand command)
    {
        if (command.Action != "masarQuery") return await service.Execute(command);
        await service.QueryMasar(command.OrderId, command.RowVer, null, HttpContext.RequestAborted);
        return command.OrderId;
    }

    [HttpGet("masar-notices")]
    public Task<object> Notices() => service.MasarInbox(null);

    [HttpPost("masar-notices/{id:int}")]
    public Task<object> ReadNotice(int id) => service.MasarInbox(id);

    [HttpPost("attachment")]
    public Task<object> SaveAttachment(SeaOrderAttachment input) => service.SaveAttachment(input);

    [HttpPost("save")]
    public Task<int> Save(SeaEditor editor) => service.SaveEditor(editor);

    [HttpPost("submit-review")]
    public Task<int> SubmitForReview(SeaEditor editor) => service.SubmitForReview(editor);
}
