using System.Reflection;
using System.Text.Json;
using FreeSql.DataAnnotations;

namespace LinkWin.Repository;

// Lightweight hook so repositories do not depend on the HTTP or log storage layers.
public static class AuditChanges
{
    public record Change(string Table, string? Id, string Kind, string? Before, string? After, string Fields);
    private static readonly AsyncLocal<Action<Change>?> Local = new();
    public static Action<Change>? Sink { get => Local.Value; set => Local.Value = value; }

    // Only scalar business fields are eligible. Credentials and free-form payloads never enter snapshots.
    static Dictionary<string,object?>? Snapshot(object? row)
    {
        if (row == null) return null;
        var result = new Dictionary<string,object?>();
        var employee = row.GetType().GetCustomAttribute<TableAttribute>()?.Name == "tb_Auth_Employee";
        foreach (var prop in row.GetType().GetProperties(BindingFlags.Instance|BindingFlags.Public))
        {
            var name = prop.Name;
            if (name is "AccountNum" or "AccountName") continue;
            if (employee && name is "EmpName" or "NameEn" or "Phone" or "Email") continue;
            var type = Nullable.GetUnderlyingType(prop.PropertyType) ?? prop.PropertyType;
            if (!prop.CanRead || prop.GetIndexParameters().Length!=0 || 
                prop.GetCustomAttribute<ColumnAttribute>()?.IsIgnore==true) continue;
            if (type != typeof(string) && !type.IsPrimitive && !type.IsEnum && type != typeof(decimal) &&
                type != typeof(DateTime) && type != typeof(Guid) && type != typeof(DateTimeOffset)) continue;
            if (new[]{"password","pwd","salt","secret","token","session","cookie","authorization","credential",
                "key","connection","signature","hash","content","url","payload","config","private","remark","value","json","body"}
                .Any(word=>name.Contains(word,StringComparison.OrdinalIgnoreCase))) continue;
            var value = prop.GetValue(row);
            if (value is string text)
            {
                if (text.Length>512 || text.Contains("Bearer ",StringComparison.OrdinalIgnoreCase) ||
                    text.Contains("password=",StringComparison.OrdinalIgnoreCase) || text.Contains("PRIVATE KEY")) continue;
            }
            result[name] = value;
        }
        return result;
    }

    // DTO 映射会原地修改实体。审计只读取标量字段，浅复制即可保留读取时的值。
    public static T? CaptureBefore<T>(T entity) where T : class =>
        Sink == null ? null : (T?)Copy(entity);

    public static object? Copy(object? row) => row == null ? null :
        typeof(object).GetMethod("MemberwiseClone",BindingFlags.Instance|BindingFlags.NonPublic)!.Invoke(row,null);

    public static void Record(object? before, object? after, object? id=null)
    {
        if (Sink == null || (before==null && after==null)) return;
        try
        {
            var type = (after ?? before)!.GetType();
            var table = type.GetCustomAttribute<TableAttribute>()?.Name ?? type.Name;
            if (table is "tb_Auth_UserSession" || table.StartsWith("tb_Logs_")) return;
            var old = Snapshot(before);
            var next = Snapshot(after);
            var kind = before==null ? "Create" : after==null ? "Delete" :
                next!.GetValueOrDefault("IsDeleted") is true ? "SoftDelete" : "Update";
            var fields = (next ?? old!)!.Keys.Where(k=>next==null || old==null ||
                !Equals(old.GetValueOrDefault(k),next.GetValueOrDefault(k))).ToArray();
            if (fields.Length==0) return;
            Sink(new(table,(id ?? (next ?? old!)!.GetValueOrDefault("Id"))?.ToString(),kind,
                old==null ? null : JsonSerializer.Serialize(old),next==null ? null : JsonSerializer.Serialize(next),
                JsonSerializer.Serialize(fields)));
        }
        catch (Exception e) { Serilog.Log.Warning("Audit snapshot failed: {Type}",e.GetType().Name); }
    }
}
