namespace LinkWin.CodeGen.Schema;

/// <summary>查询能力独立于层级写入规则，启用全量查询不会改变新增、修改或删除逻辑。</summary>
public static class QueryResourceRules
{
    public static bool IsSearchable(ColumnInfo column) =>
        !DtoColumnRules.IsAuditOrPk(column) && !DtoColumnRules.IsSensitive(column)
        && column.Name is not ("AppSecret" or "AvatarId" or "FsOpenId" or "AppKey")
        && column.SqlType is "varchar" or "nvarchar" or "char" or "nchar"
        && column.MaxLength != -1;

    public static bool IsCode(string name) =>
        name is "Code2" or "Code3" || name.EndsWith("Code", StringComparison.OrdinalIgnoreCase);

    // 生成分页查询时同步保留前端联动和批量回显所需的可选参数。
    public static bool FilterCountry(TableInfo t) => t.DatabaseName == "LwBase" && t.TableName == "tb_Basc_City";
    public static bool FilterIds(TableInfo t) => t.DatabaseName == "LwBzss" && t.TableName is "tb_Base_Customer" or "tb_Base_Supplier";

    public static string CountryIdType(TableInfo t) =>
        TypeMapper.ToCSharp(t.Columns.Single(c => c.Name == "CountryId")).TrimEnd('?');

    public static string PageParameter(TableInfo t) => SupportsAll(t) ? ", bool all = false"
        : FilterCountry(t) ? $", {CountryIdType(t)}? countryId = null" : FilterIds(t) ? $", {TypeMapper.IdClrType(t)}[]? ids = null" : "";

    public static string PageArgument(TableInfo t) => SupportsAll(t) ? ", q.All"
        : FilterCountry(t) ? ", q.CountryId" : FilterIds(t) ? ", q.Ids" : "";

    public static bool SortPageByIndex(TableInfo t) => t.DatabaseName == "LwBase"
        && t.TableName == "tb_Auth_AppsInfo" && t.Columns.Any(c => c.Name == "SortIndex");

    public static bool SupportsAll(TableInfo table) => TreeResourceRules.IsTree(table) || table.DatabaseName == "LwBase"
        && table.Module == "Auth"
        && table.TableName is "tb_Auth_AppsInfo" or "tb_Auth_CrudItem" or "tb_Auth_CrudRole" or "tb_Auth_DataRole";
}
