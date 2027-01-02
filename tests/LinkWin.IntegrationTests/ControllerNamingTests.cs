using LinkWin.CodeGen;
using LinkWin.CodeGen.Generators;
using LinkWin.CodeGen.Schema;

namespace LinkWin.IntegrationTests;

public class ControllerNamingTests
{
    [Theory]
    [InlineData("Base", "tb_Basc_City", "Basc", "CityController", "api/basc/city")]
    [InlineData("Base", "tb_Auth_AppsInfo", "Auth", "AppsInfoController", "api/auth/apps-info")]
    [InlineData("Bzss", "tb_FinsCg_BjTplInfo", "FinsCg", "BjTplInfoController", "api/finscg/bj-tpl-info")]
    [InlineData("Bzss", "tb_FinsXs_BjTplInfo", "FinsXs", "BjTplInfoController", "api/finsxs/bj-tpl-info")]
    [InlineData("Bzss", "tb_Base_Serv4ItemAttn", "Base", "Serv4ItemAttnController", "api/base/serv4-item-attn")]
    [InlineData("Bzss", "tb_Base_Serv6Status", "Base", "Serv6StatusController", "api/base/serv6-status")]
    [InlineData("Bzss", "tb_Base_Services", "Base", "ServicesController", "api/base/services")]
    [InlineData("Bzss", "tb_Base_PodPort", "Base", "PodPortController", "api/base/pod-port")]
    [InlineData("Bzss", "tb_Base_DlvRoute", "Base", "DlvRouteController", "api/base/dlv-route")]
    [InlineData("Bzss", "tb_Base_DlvStation", "Base", "DlvStationController", "api/base/dlv-station")]
    [InlineData("Bzss", "tb_Finis_FeeItem", "Finis", "FeeItemController", "api/finis/fee-item")]
    [InlineData("Bzss", "tb_Finis_FeeItemX", "Finis", "FeeItemXController", "api/finis/fee-item-x")]
    [InlineData("Bzss", "tb_Finis_FeeUnit", "Finis", "FeeUnitController", "api/finis/fee-unit")]
    public void GeneratedControllerMatchesResource(string area, string tableName, string module,
        string controller, string route)
    {
        var table = new TableInfo
        {
            TableName = tableName,
            ControllerModule = SchemaReader.ParseModule(tableName),
            EntityName = SchemaReader.ParseEntityName(tableName),
            Columns = [new ColumnInfo { Name = "Id", IsPrimaryKey = true, SqlType = "int" }]
        };
        var output = Directory.CreateTempSubdirectory("LinkWinController-");
        try
        {
            var plan = new ScaffoldPlan();
            var generator = new ControllerGenerator
            {
                Target = new AreaTarget { Area = area },
                ApiProjectPath = output.FullName
            };
            generator.Generate(table, plan);
            var dtoRoot = Path.Combine(output.FullName, "Dtos");
            new DtoGenerator { Target = generator.Target, DtosProjectPath = dtoRoot }.Generate(table, plan);
            Assert.True(plan.Apply(tableName, preview: false));

            var file = Assert.Single(output.EnumerateFiles("*Controller.cs", SearchOption.AllDirectories));
            Assert.Equal(Path.Combine("Controllers", module, controller + ".cs"),
                Path.GetRelativePath(output.FullName, file.FullName));
            var source = File.ReadAllText(file.FullName);
            var dependencyModule = module == "Finis" ? "Base" : module;
            Assert.Contains($"using LinkWin.Dtos.{area}.{dependencyModule};", source);
            Assert.Contains($"using LinkWin.Serv.{area}.{dependencyModule};", source);
            Assert.Contains($"namespace LinkWin.Api.{area}.Controllers.{module};", source);
            Assert.Contains($"class {controller} : ControllerBase", source);
            Assert.Contains($"public {controller}(I{table.EntityName}Service svc)", source);
            Assert.Contains($"[Route(\"{route}\")]", source);
            Assert.DoesNotContain("\r", source);

            var dtoDir = Path.Combine(dtoRoot, dependencyModule, table.EntityName);
            foreach (var suffix in new[] { "Dto", "CreateDto", "UpdateDto", "QueryDto" })
            {
                var name = table.EntityName + suffix;
                var dto = File.ReadAllText(Path.Combine(dtoDir, name + ".cs"));
                Assert.Contains($"namespace LinkWin.Dtos.{area}.{dependencyModule};", dto);
                Assert.Contains($"public class {name}", dto);
                Assert.DoesNotContain("\r", dto);
            }
        }
        finally
        {
            output.Delete(recursive: true);
        }
    }
}
