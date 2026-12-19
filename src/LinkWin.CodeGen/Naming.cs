using System.Text;
using LinkWin.CodeGen.Schema;

namespace LinkWin.CodeGen;

public static class Naming
{
    // 基础资料沿用实体原名，Auth、Basc 和报价模块沿用已发布的复数路由。
    public static string ControllerName(TableInfo table) =>
        (table.Module == "Base" ? table.EntityName : ToPascalPlural(table.EntityName)) + "Controller";

    public static string ResourceName(TableInfo table) =>
        ToKebab(table.Module == "Base" ? table.EntityName : ToPascalPlural(table.EntityName));

    private static string ToKebab(string pascal)
    {
        var sb = new StringBuilder();
        for (int i = 0; i < pascal.Length; i++)
        {
            if (i > 0 && char.IsUpper(pascal[i])) sb.Append('-');
            sb.Append(char.ToLowerInvariant(pascal[i]));
        }
        return sb.ToString();
    }

    // Country → "Countries"；MenuInfo → "MenuInfos"（PascalCase 复数）
    public static string ToPascalPlural(string pascal)
    {
        return pascal.EndsWith("y") ? pascal.Substring(0, pascal.Length - 1) + "ies" : pascal + "s";
    }
}
