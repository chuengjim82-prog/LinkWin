namespace LinkWin.CodeGen.Schema;

public static class TypeMapper
{
    public static string ToCSharp(ColumnInfo col)
    {
        var baseType = col.SqlType switch
        {
            "bigint" => "long",
            "int" => "int",
            "smallint" => "short",
            "tinyint" => "byte",
            "bit" => "bool",
            "decimal" or "numeric" or "money" or "smallmoney" => "decimal",
            "float" => "double",
            "real" => "float",
            "datetime" or "datetime2" or "smalldatetime" or "date" => "DateTime",
            "datetimeoffset" => "DateTimeOffset",
            "time" => "TimeSpan",
            "uniqueidentifier" => "Guid",
            "varbinary" or "binary" or "image" => "byte[]",
            "varchar" or "nvarchar" or "char" or "nchar" or "text" or "ntext" or "xml" => "string",
            _ => "string"
        };
        // 引用类型（string、byte[]）的可空用 `?` 注解；值类型可空用 Nullable<T>
        if (col.IsNullable)
        {
            return baseType == "string" || baseType == "byte[]" ? baseType + "?" : baseType + "?";
        }
        return baseType;
    }

    /// <summary>主键 Id 的 CLR 类型。未找到时按 bigint 处理。</summary>
    public static string IdClrType(TableInfo table)
    {
        var id = table.Columns.FirstOrDefault(c =>
            c.IsPrimaryKey && c.Name.Equals("Id", StringComparison.OrdinalIgnoreCase));
        if (id == null) return "long";
        var type = ToCSharp(id);
        return type.EndsWith('?') ? type[..^1] : type;
    }

    /// <summary>ASP.NET 路由约束。int 以外仍用 long，避免 short 等没有对应约束。</summary>
    public static string IdRouteConstraint(string idClrType) => idClrType == "int" ? "int" : "long";
}
