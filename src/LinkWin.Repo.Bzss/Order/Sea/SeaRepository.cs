using System.Data;
using LinkWin.Core.Dtos;
using LinkWin.Repository;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;

namespace LinkWin.Repo.Bzss.Order;

// One scoped connection. Identifiers come exclusively from the service's fixed table and field lists.
public sealed partial class SeaRepository(IConfiguration config, ICurrentUser user) : ISeaRepository
{
    readonly SqlConnection connection = new(DatabaseServiceCollectionExtensions.ResolveConnection(config, DbKeys.Bzss));
    SqlTransaction? transaction;

    public bool FinanceEnabled => bool.TryParse(config["Finance:Enabled"], out var enabled) && enabled;

    public async Task FinanceEventAsync(int orderId, string operation, string? side = null, string? reason = null)
    {
        if (!FinanceEnabled) return;
        const string sql = "EXEC LinkWinFmis.dbo.usp_Fins_ImportOrder @orderId,@uid,@operation,@side,@reason";
        await using var cmd = new SqlCommand(sql, connection, transaction);
        Bind(cmd, new { orderId, uid = user.UserId, operation, side, reason });
        try { await cmd.ExecuteNonQueryAsync(); }
        catch (SqlException ex) when (ex.Number is >= 52201 and <= 52209)
        {
            throw new BusinessException(FinanceMessages.Error(ex.Number));
        }
    }

    public async Task<T> RunTransactionAsync<T>(Func<Task<T>> work, CancellationToken ct = default)
    {
        if (connection.State != ConnectionState.Open) await connection.OpenAsync(ct);
        await using var tx = (SqlTransaction)await connection.BeginTransactionAsync(ct);
        transaction = tx;
        try
        {
            var result = await work();
            await tx.CommitAsync();
            if (deliveryPending) await DeliverAfterCommit();
            return result;
        }
        catch (SqlException ex) when (ex.Number is 2601 or 2627 or 547 or 2628 or 8152 or 8115 or 241 or 8114)
        {
            throw new BusinessException(ex.Number is 2601 or 2627 ? "编号重复，请刷新后核对" : "请检查字段长度、格式和关联数据");
        }
        finally
        {
            deliveryPending = false;
            transaction = null;
        }
    }

    public ValueTask DisposeAsync() => connection.DisposeAsync();

    private static void Bind(SqlCommand cmd, object? args)
    {
        if (args != null)
        {
            var values = args as Row ?? new Row();
            if (args != values)
                foreach (var p in args.GetType().GetProperties()) values[p.Name] = p.GetValue(args);
            foreach (var pair in values) cmd.Parameters.AddWithValue("@" + pair.Key, pair.Value ?? DBNull.Value);
        }
    }

    private async Task<List<Row>> Query(string sql, object? args = null)
    {
        await using var cmd = new SqlCommand(sql, connection, transaction);
        Bind(cmd, args);
        await using var reader = await cmd.ExecuteReaderAsync();
        return await ReadRowsAsync(reader, CancellationToken.None);
    }

    // Each statement returns one named result set. The entire batch shares one parameter list.
    private async Task<Dictionary<string, List<Row>>> ReadBatchAsync(
        object? args, CancellationToken ct, params (string Name, string Sql)[] queries)
    {
        if (connection.State != ConnectionState.Open) await connection.OpenAsync(ct);
        var sql = string.Join(";\n", queries.Select(q => q.Sql));
        await using var cmd = new SqlCommand(sql, connection, transaction);
        Bind(cmd, args);
        await using var reader = await cmd.ExecuteReaderAsync(ct);
        var results = new Dictionary<string, List<Row>>(queries.Length);
        foreach (var (name, _) in queries)
        {
            if (results.Count != 0 && !await reader.NextResultAsync(ct))
                throw new InvalidOperationException($"海运查询缺少结果集 {name}");
            results.Add(name, await ReadRowsAsync(reader, ct));
        }
        if (await reader.NextResultAsync(ct)) throw new InvalidOperationException("海运查询返回了多余的结果集");
        return results;
    }

    private static async Task<List<Row>> ReadRowsAsync(SqlDataReader reader, CancellationToken ct)
    {
        var names = Enumerable.Range(0, reader.FieldCount).Select(reader.GetName).ToArray();
        var rows = new List<Row>();
        while (await reader.ReadAsync(ct))
        {
            var row = new Row();
            for (var i = 0; i < reader.FieldCount; i++)
                row[names[i]] = reader.IsDBNull(i) ? null :
                    reader.GetValue(i) is byte[] bytes ? Convert.ToBase64String(bytes) : reader.GetValue(i);
            rows.Add(row);
        }
        return rows;
    }

    private async Task<Row> One(string sql, object? args = null) =>
        (await Query(sql, args)).SingleOrDefault() ?? throw new BusinessException("记录不存在或不属于本单");

    public async Task<int> Insert(string table, Row fields)
    {
        var data = new Row { ["CreatorId"] = user.UserId, ["CreatorNic"] = user.UserNic, ["CreateTime"] = DateTime.UtcNow };
        foreach (var pair in fields) data.Add(pair.Key, pair.Value);
        var names = string.Join(",", data.Keys.Select(k => $"[{k}]"));
        var values = string.Join(",", data.Keys.Select(k => "@" + k));
        return (await One($"insert dbo.{table} ({names}) output inserted.Id values ({values})", data)).Number("Id");
    }

    public async Task Update(string table, int orderId, int id, Row fields)
    {
        var data = new Row { ["UpdaterId"] = user.UserId, ["UpdaterNic"] = user.UserNic, ["UpdateTime"] = DateTime.UtcNow };
        foreach (var pair in fields) data.Add(pair.Key, pair.Value);
        var set = string.Join(",", data.Keys.Select(k => $"[{k}]=@{k}"));
        var where = table switch
        {
            SeaTables.Header => "Id=@oid",
            _ => "OrderId=@oid and Id=@rid"
        };
        data["oid"] = orderId;
        data["rid"] = id;
        var active = table is SeaTables.Header or SeaTables.Attachment ? "isnull(IsDeleted,0)=0" : "IsDeleted=0";
        await One($"update dbo.{table} set {set} output inserted.IsDeleted where {where} and {active}", data);
    }
}
