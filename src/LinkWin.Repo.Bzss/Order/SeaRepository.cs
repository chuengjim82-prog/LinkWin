using System.Data;
using LinkWin.Core.Dtos;
using LinkWin.Repository;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;

namespace LinkWin.Repo.Bzss.Order;

public sealed class Row : Dictionary<string, object?>
{
    public long Number(string key) => Convert.ToInt64(this.GetValueOrDefault(key));
    public string Text(string key) => this.GetValueOrDefault(key)?.ToString() ?? "";
}

// One scoped connection. Identifiers come exclusively from the service's fixed table and field lists.
public sealed class SeaRepository(IConfiguration config, ICurrentUser user) : IAsyncDisposable
{
    readonly SqlConnection connection = new(DatabaseServiceCollectionExtensions.ResolveConnection(config, DbKeys.Bzss));
    SqlTransaction? transaction;

    public async Task<T> Run<T>(Func<Task<T>> work)
    {
        await connection.OpenAsync();
        await using var tx = (SqlTransaction)await connection.BeginTransactionAsync();
        transaction = tx;
        try
        {
            var result = await work();
            await tx.CommitAsync();
            return result;
        }
        catch (SqlException ex) when (ex.Number is 2601 or 2627 or 547 or 2628 or 8152 or 8115 or 241 or 8114)
        {
            throw new BusinessException(ex.Number is 2601 or 2627 ? "编号重复，请刷新后核对" : "请检查字段长度、格式和关联数据");
        }
    }

    public ValueTask DisposeAsync() => connection.DisposeAsync();

    public async Task<List<Row>> Query(string sql, object? args = null)
    {
        await using var cmd = new SqlCommand(sql, connection, transaction);
        if (args != null)
        {
            var values = args as Row ?? new Row();
            if (args != values)
                foreach (var p in args.GetType().GetProperties()) values[p.Name] = p.GetValue(args);
            foreach (var pair in values) cmd.Parameters.AddWithValue("@" + pair.Key, pair.Value ?? DBNull.Value);
        }
        await using var reader = await cmd.ExecuteReaderAsync();
        var rows = new List<Row>();
        while (await reader.ReadAsync())
        {
            var row = new Row();
            for (var i = 0; i < reader.FieldCount; i++)
                row[reader.GetName(i)] = reader.IsDBNull(i) ? null :
                    reader.GetValue(i) is byte[] bytes ? Convert.ToBase64String(bytes) : reader.GetValue(i);
            rows.Add(row);
        }
        return rows;
    }

    public async Task<Row> One(string sql, object? args = null) =>
        (await Query(sql, args)).SingleOrDefault() ?? throw new BusinessException("记录不存在或不属于本单");

    public async Task<long> Insert(string table, Row fields)
    {
        var data = new Row { ["CreatorId"] = user.UserId, ["CreatorNic"] = user.UserNic, ["CreateTime"] = DateTime.UtcNow };
        foreach (var pair in fields) data.Add(pair.Key, pair.Value);
        var names = string.Join(",", data.Keys.Select(k => $"[{k}]"));
        var values = string.Join(",", data.Keys.Select(k => "@" + k));
        var key = table == "tb_Order_Waybill" ? "OrderId" : "Id";
        return (await One($"insert dbo.{table} ({names}) output inserted.{key} as Id values ({values})", data)).Number("Id");
    }

    public async Task Update(string table, long orderId, long id, Row fields)
    {
        var data = new Row { ["UpdaterId"] = user.UserId, ["UpdaterNic"] = user.UserNic, ["UpdateTime"] = DateTime.UtcNow };
        foreach (var pair in fields) data.Add(pair.Key, pair.Value);
        var set = string.Join(",", data.Keys.Select(k => $"[{k}]=@{k}"));
        var where = table switch
        {
            "tb_Order_BaseInfo" => "Id=@oid",
            "tb_Order_Waybill" => "OrderId=@oid",
            _ => "OrderId=@oid and Id=@rid"
        };
        data["oid"] = orderId;
        data["rid"] = id;
        await One($"update dbo.{table} set {set} output inserted.IsDeleted where {where} and IsDeleted=0", data);
    }
}
