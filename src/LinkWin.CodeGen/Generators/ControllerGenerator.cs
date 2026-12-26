using System.Text;
using LinkWin.CodeGen.Schema;

namespace LinkWin.CodeGen.Generators;

public class ControllerGenerator
{
    public string ApiProjectPath { get; init; } = "";
    public AreaTarget Target { get; init; } = new();

    public void Generate(TableInfo t, ScaffoldPlan plan)
    {
        var dir = Path.Combine(ApiProjectPath, "Controllers", t.ControllerModule);
        var controller = Naming.ControllerName(t);
        var file = Path.Combine(dir, $"{controller}.cs");

        var moduleLower = t.ControllerModule.ToLowerInvariant();
        var resource = Naming.ResourceName(t);
        var idType = TypeMapper.IdClrType(t);
        var idRoute = TypeMapper.IdRouteConstraint(idType);

        var sb = new StringBuilder();
        sb.AppendLine("using Microsoft.AspNetCore.Authorization;");
        sb.AppendLine("using Microsoft.AspNetCore.Mvc;");
        sb.AppendLine($"using {AreaTarget.SharedDtos};");
        sb.AppendLine($"using {Target.DtosNamespace}.{t.Module};");
        sb.AppendLine($"using {Target.ServiceNamespace}.{t.Module};");
        sb.AppendLine();
        sb.AppendLine($"namespace {Target.ApiNamespace}.Controllers.{t.ControllerModule};");
        sb.AppendLine();
        sb.AppendLine("[ApiController]");
        sb.AppendLine($"[Route(\"api/{moduleLower}/{resource}\")]");
        sb.AppendLine("[Authorize]");
        sb.AppendLine($"public partial class {controller} : ControllerBase");
        sb.AppendLine("{");
        sb.AppendLine($"    private readonly I{t.EntityName}Service _svc;");
        sb.AppendLine($"    public {controller}(I{t.EntityName}Service svc) => _svc = svc;");
        sb.AppendLine();
        sb.AppendLine($"    [HttpGet]");
        sb.AppendLine($"    public Task<PagedResult<{t.EntityName}Dto>> Page([FromQuery] {t.EntityName}QueryDto q) => _svc.PageAsync(q, HttpContext.RequestAborted);");
        sb.AppendLine();
        sb.AppendLine($"    [HttpGet(\"{{id:{idRoute}}}\")]");
        sb.AppendLine($"    public Task<{t.EntityName}Dto?> Get({idType} id) => _svc.GetAsync(id, HttpContext.RequestAborted);");
        sb.AppendLine();
        sb.AppendLine($"    [HttpPost]");
        sb.AppendLine($"    public Task<{idType}> Create([FromBody] {t.EntityName}CreateDto dto) => _svc.CreateAsync(dto);");
        sb.AppendLine();
        sb.AppendLine($"    [HttpPut(\"{{id:{idRoute}}}\")]");
        sb.AppendLine($"    public Task Update({idType} id, [FromBody] {t.EntityName}UpdateDto dto) => _svc.UpdateAsync(id, dto);");
        sb.AppendLine();
        sb.AppendLine($"    [HttpDelete(\"{{id:{idRoute}}}\")]");
        sb.AppendLine($"    public Task Delete({idType} id) => _svc.DeleteAsync(id);");
        sb.AppendLine("}");

        plan.Add(file, sb.ToString());
    }
}
