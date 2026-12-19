using System.Text;
using LinkWin.CodeGen.Schema;

namespace LinkWin.CodeGen.Generators;

public class RepositoryGenerator
{
    public string RepositoryProjectPath { get; init; } = "";
    public AreaTarget Target { get; init; } = new();

    public void Generate(TableInfo t)
    {
        var dir = Path.Combine(RepositoryProjectPath, t.Module, t.EntityName);
        Directory.CreateDirectory(dir);

        File.WriteAllText(Path.Combine(dir, $"I{t.EntityName}Repository.cs"), BuildInterface(t));
        File.WriteAllText(Path.Combine(dir, $"{t.EntityName}Repository.cs"), BuildImplementation(t));
    }

    string BuildInterface(TableInfo t)
    {
        var sb = new StringBuilder();
        sb.AppendLine($"using {Target.EntityNamespace}.{t.Module};");
        sb.AppendLine($"using {AreaTarget.RepositoryAbstractions};");
        sb.AppendLine();
        sb.AppendLine($"namespace {Target.RepositoryNamespace}.{t.Module};");
        sb.AppendLine();
        var idType = TypeMapper.IdClrType(t);
        sb.AppendLine($"public partial interface I{t.EntityName}Repository : IRepository");
        sb.AppendLine("{");
        sb.AppendLine($"    Task<{t.EntityName}?> GetAsync({idType} id, CancellationToken ct = default);");
        sb.AppendLine($"    Task<(long total, List<{t.EntityName}> items)> PageAsync(int page, int size, string? keyword{QueryResourceRules.PageParameter(t)}, CancellationToken ct = default);");
        sb.AppendLine($"    Task<{idType}> InsertAsync({t.EntityName} entity);");
        sb.AppendLine($"    Task<int> UpdateAsync({t.EntityName} entity, {t.EntityName}? before = null);");
        sb.AppendLine($"    Task<int> SoftDeleteAsync({idType} id);");
        sb.AppendLine("}");
        return sb.ToString();
    }

    string BuildImplementation(TableInfo t)
    {
        var dbKey = Target.DbKey;
        var sb = new StringBuilder();
        sb.AppendLine("using FreeSql;");
        sb.AppendLine("using Microsoft.Extensions.DependencyInjection;");
        sb.AppendLine($"using {Target.EntityNamespace}.{t.Module};");
        sb.AppendLine($"using {AreaTarget.RepositoryAbstractions};");
        sb.AppendLine();
        sb.AppendLine($"namespace {Target.RepositoryNamespace}.{t.Module};");
        sb.AppendLine();

        sb.AppendLine($"public partial class {t.EntityName}Repository : RepositoryBase<{t.EntityName}>, I{t.EntityName}Repository");
        sb.AppendLine("{");
        sb.AppendLine($"    public {t.EntityName}Repository(");
        sb.AppendLine($"        [FromKeyedServices({dbKey})] IFreeSql fsql,");
        sb.AppendLine("        ICurrentUser currentUser)");
        sb.AppendLine("        : base(fsql, currentUser) { }");
        sb.AppendLine();
        var idType = TypeMapper.IdClrType(t);
        sb.AppendLine($"    public Task<{t.EntityName}?> GetAsync({idType} id, CancellationToken ct = default) => GetByIdAsync(id, ct);");
        sb.AppendLine(idType == "long"
            ? $"    public Task<long> InsertAsync({t.EntityName} entity) => InsertEntityAsync(entity);"
            : $"    public async Task<{idType}> InsertAsync({t.EntityName} entity) => ({idType})await InsertEntityAsync(entity);");
        sb.AppendLine($"    public Task<int> UpdateAsync({t.EntityName} entity, {t.EntityName}? before = null) => UpdateEntityAsync(entity, before);");
        sb.AppendLine($"    public Task<int> SoftDeleteAsync({idType} id) => SoftDeleteByIdAsync(id);");
        sb.AppendLine(BuildPlainPageAsync(t));
        sb.AppendLine("}");
        return sb.ToString();
    }

    static string BuildPlainPageAsync(TableInfo t)
    {
        var sb = new StringBuilder();
        sb.AppendLine();
        sb.AppendLine($"    public async Task<(long total, List<{t.EntityName}> items)> PageAsync(int page, int size, string? keyword{QueryResourceRules.PageParameter(t)}, CancellationToken ct = default)");
        sb.AppendLine("    {");
        sb.AppendLine("        var select = Repo.Select.Where(x => !x.IsDeleted);");
        if (QueryResourceRules.FilterCountry(t))
            sb.AppendLine("        if (countryId.HasValue) select = select.Where(x => x.CountryId == countryId.Value);");
        if (QueryResourceRules.FilterIds(t))
            sb.AppendLine("        if (ids is { Length: > 0 }) select = select.Where(x => ids.Contains(x.Id));");
        sb.AppendLine("        var kw = KeywordQueryExtensions.Normalize(keyword);");
        var searchable = t.Columns.Where(QueryResourceRules.IsSearchable).ToList();
        if (searchable.Count > 0)
        {
            var expr = string.Join(" || ", searchable.Select(c =>
            {
                var method = QueryResourceRules.IsCode(c.Name) ? "StartsWith" : "Contains";
                return $"(x.{c.Name} != null && x.{c.Name}.{method}(kw))";
            }));
            sb.AppendLine("        if (kw != null)");
            sb.AppendLine("        {");
            sb.AppendLine($"            select = select.Where(x => {expr});");
            sb.AppendLine("        }");
        }
        else
        {
            // 只有数字关联键的表仍应处理关键字，避免返回未过滤的全表。
            sb.AppendLine("        if (kw != null)");
            sb.AppendLine("        {");
            sb.AppendLine("            if (!long.TryParse(kw, out var id)) return (0, new());");
            sb.AppendLine("            select = select.Where(x => x.Id == id);");
            sb.AppendLine("        }");
        }
        var pageOrder = ".OrderByDescending(x => x.CreateTime).OrderByDescending(x => x.Id)";
        if (QueryResourceRules.SupportsAll(t))
        {
            var sortColumn = t.Columns.FirstOrDefault(c => c.Name == "SortIndex");
            var sort = sortColumn == null ? "" : $".OrderBy(x => x.SortIndex{(sortColumn.IsNullable ? " ?? 0" : "")})";
            if (QueryResourceRules.SortPageByIndex(t)) pageOrder = sort + ".OrderBy(x => x.Id)";
            sb.AppendLine("        if (all)");
            sb.AppendLine("        {");
            sb.AppendLine($"            var allItems = await select{sort}.OrderBy(x => x.Id).ToListAsync(ct);");
            sb.AppendLine("            return (allItems.Count, allItems);");
            sb.AppendLine("        }");
        }
        sb.AppendLine("        var total = await select.CountAsync(ct);");
        sb.AppendLine($"        var items = await select{pageOrder}.Page(page, size).ToListAsync(ct);");
        sb.AppendLine("        return (total, items);");
        sb.AppendLine("    }");
        return sb.ToString();
    }
}
