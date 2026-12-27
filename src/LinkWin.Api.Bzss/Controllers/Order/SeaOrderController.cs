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

    [HttpGet("{id:long}")]
    public Task<object> Get(long id) => service.Detail(id, HttpContext.RequestAborted);

    [HttpPost("command")]
    public Task<long> Execute(SeaCommand command) => service.Execute(command);

    [HttpPost("attachment")]
    public Task<object> SaveAttachment(SeaOrderAttachment input) => service.SaveAttachment(input);

    [HttpPost("save")]
    public Task<long> Save(SeaEditor editor) => service.SaveEditor(editor);

    [HttpPost("submit-review")]
    public Task<long> SubmitForReview(SeaEditor editor) => service.SubmitForReview(editor);
}
