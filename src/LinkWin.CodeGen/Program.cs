using Microsoft.Extensions.Configuration;
using LinkWin.CodeGen;
using LinkWin.CodeGen.Generators;
using LinkWin.CodeGen.Schema;

var cfg = new ConfigurationBuilder()
    .SetBasePath(AppContext.BaseDirectory)
    .AddJsonFile("appsettings.json")
    .Build();

// AppContext.BaseDirectory is .../src/LinkWin.CodeGen/bin/Debug/net8.0/
// Solution root is 5 levels up: net8.0 -> Debug -> bin -> LinkWin.CodeGen -> src -> root
var slnRoot = Path.GetFullPath(Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "..", ".."));
Console.WriteLine($"[Debug] slnRoot = {slnRoot}");

var targets = cfg.GetSection("Targets").GetChildren().Select(section => new AreaTarget
{
    Area = section["Area"] ?? "",
    DatabaseName = section["DatabaseName"] ?? "",
    ConnectionString = section["ConnectionString"] ?? "",
    DbKey = section["DbKey"] ?? "",
    EntityProject = section["EntityProject"] ?? "",
    RepositoryProject = section["RepositoryProject"] ?? "",
    DtosProject = section["DtosProject"] ?? "",
    ServiceProject = section["ServiceProject"] ?? "",
    ApiProject = section["ApiProject"]
}).Where(t => t.Area.Length > 0).ToList();

if (args.Length > 0)
{
    var selected = new HashSet<string>(args, StringComparer.OrdinalIgnoreCase);
    targets = targets.Where(t => selected.Contains(t.Area)).ToList();
}

if (targets.Count == 0)
{
    Console.Error.WriteLine("没有匹配的生成目标。请在 appsettings.json 的 Targets 中配置，或传入区域名，例如：dotnet run -- Bzss");
    return 1;
}

var reader = new SchemaReader();
foreach (var target in targets)
    GenerateArea(slnRoot, reader, target);

Console.WriteLine("Done.");
return 0;

static void GenerateArea(string slnRoot, SchemaReader reader, AreaTarget target)
{
    Console.WriteLine($"Area {target.Area} -> {target.DatabaseName}");
    var entityGen = new EntityGenerator { EntityProjectPath = Path.Combine(slnRoot, target.EntityProject), Target = target };
    var repoGen = new RepositoryGenerator { RepositoryProjectPath = Path.Combine(slnRoot, target.RepositoryProject), Target = target };
    var dtoGen = new DtoGenerator { DtosProjectPath = Path.Combine(slnRoot, target.DtosProject), Target = target };
    var svcGen = new ServiceGenerator { ServiceProjectPath = Path.Combine(slnRoot, target.ServiceProject), Target = target };

    var tables = reader.Read(target.DatabaseName, target.ConnectionString);
    tables.RemoveAll(t =>
    {
        if (EntityGenerator.BaseClass(t) != null) return false;
        Console.WriteLine($"Skipped: {t.TableName} 的主键或审计列需要专用映射");
        return true;
    });
    foreach (var table in tables)
    {
        entityGen.Generate(table);
        repoGen.Generate(table);
        dtoGen.Generate(table);
        svcGen.Generate(table);
        Console.WriteLine($"Generated: {target.Area}/{table.Module}/{table.EntityName}");
    }

    if (string.IsNullOrWhiteSpace(target.ApiProject))
        return;

    var apiPath = Path.Combine(slnRoot, target.ApiProject);
    var controllers = new ControllerGenerator { ApiProjectPath = apiPath, Target = target };
    foreach (var table in tables)
        controllers.Generate(table);
    new ValidatorGenerator
    {
        ApiProjectPath = apiPath,
        DtosProjectPath = Path.Combine(slnRoot, target.DtosProject),
        Target = target
    }.Generate(tables);
    Console.WriteLine($"Generated: {target.Area} API controllers and validators");
}
