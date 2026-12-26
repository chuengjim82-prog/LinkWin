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

var preview = args.Contains("--preview", StringComparer.OrdinalIgnoreCase);
var only = args.Where(a => a.StartsWith("--table=")).Select(a => a[8..]).ToHashSet(StringComparer.OrdinalIgnoreCase);
args = args.Where(a => !a.StartsWith("--table=")).ToArray();
args = args.Where(a => !a.Equals("--preview", StringComparison.OrdinalIgnoreCase)).ToArray();
if (preview) Console.WriteLine("预览模式，不写入文件");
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
    GenerateArea(slnRoot, reader, target, preview, only);

Console.WriteLine("Done.");
return 0;

static void GenerateArea(string slnRoot, SchemaReader reader, AreaTarget target, bool preview, HashSet<string> only)
{
    Console.WriteLine($"Area {target.Area} -> {target.DatabaseName}");
    var entityGen = new EntityGenerator { EntityProjectPath = Path.Combine(slnRoot, target.EntityProject), Target = target };
    var repoGen = new RepositoryGenerator { RepositoryProjectPath = Path.Combine(slnRoot, target.RepositoryProject), Target = target };
    var dtoGen = new DtoGenerator { DtosProjectPath = Path.Combine(slnRoot, target.DtosProject), Target = target };
    var svcGen = new ServiceGenerator { ServiceProjectPath = Path.Combine(slnRoot, target.ServiceProject), Target = target };

    var apiPath = string.IsNullOrWhiteSpace(target.ApiProject) ? null : Path.Combine(slnRoot, target.ApiProject);
    foreach (var table in reader.Read(target.DatabaseName, target.ConnectionString))
    {
        if (only.Count > 0 && !only.Contains(table.TableName)) continue;
        // 历史空表可能仍在库中，城市、币种仅使用 Basc 下的新表。
        if (table.TableName is "tb_Base_City" or "tb_Base_Currency") continue;
        if (table.Module == "Order" || table.TableName is "tb_Basc_Language" or "tb_Basc_LangArea"
            or "tb_Basc_LangText" or "tb_Basc_LangTextItem" or "tb_Base_ConsigneeCr" or "tb_Auth_UserSession"
            || EntityGenerator.BaseClass(table) == null)
        {
            Console.WriteLine($"跳过 {table.TableName}，使用专用映射或事务");
            continue;
        }

        var plan = new ScaffoldPlan();
        entityGen.Generate(table, plan);
        // 组织架构使用专用事务和管理员接口，禁止生成绕过任职校验的通用 CRUD。
        if (table.TableName is "tb_Auth_Department" or "tb_Auth_Employee" or "tb_Auth_DeptEmpl")
        {
            plan.Apply(table.TableName, preview);
            continue;
        }
        repoGen.Generate(table, plan);
        dtoGen.Generate(table, plan);
        svcGen.Generate(table, plan);
        if (apiPath != null)
        {
            new ControllerGenerator { ApiProjectPath = apiPath, Target = target }.Generate(table, plan);
            new ValidatorGenerator { ApiProjectPath = apiPath, Target = target }.Generate(table, plan);
        }
        if (plan.Apply(table.TableName, preview))
            Console.WriteLine($"Generated: {target.Area}/{table.Module}/{table.EntityName}");
    }
}
