using System.Text;
using LinkWin.CodeGen.Schema;

namespace LinkWin.CodeGen;

public static class Naming
{
    // 控制器和资源名按实体命名，保留 Services 等实体名本身的结尾。
    public static string ControllerName(TableInfo table) => table.EntityName + "Controller";

    public static string ResourceName(TableInfo table) => ToKebab(table.EntityName);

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
}
