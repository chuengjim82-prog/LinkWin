using LinkWin.Dtos.Bzss.Order;
using LinkWin.Serv.Bzss.Order;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace LinkWin.Api.Bzss.Controllers;

[Authorize]
[ApiController]
[Route("api/sea-orders")]
public class SeaOrdersController(SeaOrderService service) : ControllerBase
{
    [HttpGet("options")]
    public Task<object> Options() => service.Options();

    [HttpPost("search")]
    public Task<object> Search(SeaSearch query) => service.Search(query);

    [HttpGet("{id:long}")]
    public Task<object> Get(long id) => service.Detail(id);

    [HttpPost("command")]
    public Task<long> Execute(SeaCommand command) => service.Execute(command);
}
