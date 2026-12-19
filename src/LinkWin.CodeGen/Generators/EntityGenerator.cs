using System.Text;
using LinkWin.CodeGen.Schema;

namespace LinkWin.CodeGen.Generators;

public class EntityGenerator
{
    public string EntityProjectPath { get; init; } = "";
    public AreaTarget Target { get; init; } = new();

    // 缺少必要审计字段、复合主键或非自增主键的表由专用仓储维护。
    public static string? BaseClass(TableInfo t)
    {
        if (t.Columns.Count(c => c.IsPrimaryKey) != 1 ||
            !t.Columns.Any(c => c is { Name: "Id", IsPrimaryKey: true, IsIdentity: true, SqlType: "int" or "bigint" }))
            return null;

        var fields = t.Columns.ToDictionary(c => c.Name, c => TypeMapper.ToCSharp(c));
        bool Matches(string name, string type) => fields.GetValueOrDefault(name)?.TrimEnd('?') == type;
        if (!Matches("CreatorId", "int") || !Matches("CreatorNic", "string") || !Matches("CreateTime", "DateTime")
            || !Matches("DeleterId", "int") || !Matches("DeleterNic", "string") || !Matches("DeleteTime", "DateTime")
            || !Matches("IsDeleted", "bool"))
            return null;

        var key = TypeMapper.IdClrType(t);
        var nullableTime = fields["CreateTime"] == "DateTime?";
        if (!fields.ContainsKey("UpdaterId") && !fields.ContainsKey("UpdaterNic") && !fields.ContainsKey("UpdateTime"))
            return nullableTime ? null : $"CreateDeleteEntity<{key}>";
        if (!Matches("UpdaterId", "int") || !Matches("UpdaterNic", "string") || !Matches("UpdateTime", "DateTime"))
            return null;
        return nullableTime ? $"NullableTimeAuditEntity<{key}>" : $"AuditEntity<{key}>";
    }

    public void Generate(TableInfo t)
    {
        var baseClass = BaseClass(t) ?? throw new NotSupportedException($"不支持通用 CRUD 的表 {t.TableName}");
        var dir = Path.Combine(EntityProjectPath, t.Module);
        Directory.CreateDirectory(dir);
        var sb = new StringBuilder();
        sb.AppendLine("using FreeSql.DataAnnotations;");
        sb.AppendLine($"using {AreaTarget.EntityAbstractions};");
        sb.AppendLine();
        sb.AppendLine($"namespace {Target.EntityNamespace}.{t.Module};");
        sb.AppendLine();
        sb.AppendLine($"[Table(Name = \"{t.TableName}\")]");
        sb.AppendLine($"public class {t.EntityName} : {baseClass}");
        sb.AppendLine("{");
        foreach (var c in t.Columns.Where(c => !DtoColumnRules.IsAuditOrPk(c)))
        {
            var type = TypeMapper.ToCSharp(c);
            var defaultInit = type == "string" ? " = \"\";" : "";
            sb.AppendLine($"    public {type} {c.Name} {{ get; set; }}{defaultInit}");
        }
        sb.AppendLine("}");
        File.WriteAllText(Path.Combine(dir, $"{t.EntityName}.cs"), sb.ToString());
    }
}
