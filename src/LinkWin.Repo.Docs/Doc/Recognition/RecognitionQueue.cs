using System.Data;
using LinkWin.Ent.Docs.Doc;
using LinkWin.Repository;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;

namespace LinkWin.Repo.Docs.Doc;

public sealed class RecognitionQueue(IConfiguration config) : IRecognitionQueue
{
    private SqlConnection Connect() => new(DatabaseServiceCollectionExtensions.ResolveConnection(config, DbKeys.Docs));

    public async Task<Recognition?> ClaimAsync(CancellationToken ct)
    {
        await using var conn = Connect();
        await conn.OpenAsync(ct);
        await using var cmd = conn.CreateCommand();
        // 文件使用入队主机的 Data Protection 密钥。主机名只用于任务分流，不作为授权凭证。
        cmd.CommandText = """
            ;WITH candidate AS (
                SELECT TOP (1) * FROM dbo.tb_OcrAi_Recognition WITH (UPDLOCK,READPAST,READCOMMITTEDLOCK)
                WHERE QueueHost=HOST_NAME() AND InvalidatedAt IS NULL AND
                  ((Statusi=0 AND NextRunAt<=SYSUTCDATETIME()) OR (Statusi=1 AND LeaseUntil<=SYSUTCDATETIME()))
                ORDER BY NextRunAt,Id
            )
            UPDATE candidate SET Statusi=1, AttemptCount=AttemptCount+1, StartedAt=SYSUTCDATETIME(),
                LeaseUntil=DATEADD(second,240,SYSUTCDATETIME()), UpdateTime=SYSUTCDATETIME()
            OUTPUT inserted.Id, inserted.AppId, inserted.RequestId, inserted.FormFileId, inserted.AttnType,
                inserted.Provider, inserted.ModelName, inserted.PromptVersion, inserted.InputPayload,
                inserted.AttemptCount, inserted.RowVer, inserted.ProfileId;
            """;
        await using var reader = await cmd.ExecuteReaderAsync(ct);
        if (!await reader.ReadAsync(ct)) return null;
        return new Recognition
        {
            Id = reader.GetInt32(0), AppId = reader.GetInt32(1), RequestId = reader.GetGuid(2),
            FormFileId = reader.GetInt32(3), AttnType = reader.GetString(4),
            Provider = reader[5] as string, ModelName = reader[6] as string, PromptVersion = reader[7] as string,
            InputPayload = reader[8] as byte[], AttemptCount = reader.GetInt32(9), RowVer = (byte[])reader[10], ProfileId = reader[11] as int?
        };
    }

    public async Task<bool> FinishAsync(Recognition row, int retryDelay, CancellationToken ct)
    {
        await using var conn = Connect();
        await conn.OpenAsync(ct);
        await using var cmd = conn.CreateCommand();
        cmd.CommandText = """
            UPDATE dbo.tb_OcrAi_Recognition
            SET Statusi=@status, LeaseUntil=NULL, UpdateTime=SYSUTCDATETIME(),
                FinishedAt=CASE WHEN @status<>0 THEN SYSUTCDATETIME() END,
                NextRunAt=DATEADD(second,@delay,SYSUTCDATETIME()),
                InputPayload=CASE WHEN @status=0 THEN InputPayload END,
                ResultJson=@result, ValidationJson=@validation, ErrorCode=@error
            WHERE Id=@id AND Statusi=1 AND RowVer=@version AND InvalidatedAt IS NULL
              AND LeaseUntil>SYSUTCDATETIME()
            """;
        cmd.Parameters.AddWithValue("@id", row.Id);
        cmd.Parameters.AddWithValue("@status", row.Statusi);
        cmd.Parameters.AddWithValue("@delay", retryDelay);
        cmd.Parameters.Add("@version", SqlDbType.Binary, 8).Value = row.RowVer;
        cmd.Parameters.Add("@result", SqlDbType.NVarChar, -1).Value = (object?)row.ResultJson ?? DBNull.Value;
        cmd.Parameters.Add("@validation", SqlDbType.NVarChar, -1).Value = (object?)row.ValidationJson ?? DBNull.Value;
        cmd.Parameters.Add("@error", SqlDbType.VarChar, 64).Value = (object?)row.ErrorCode ?? DBNull.Value;
        return await cmd.ExecuteNonQueryAsync(ct) == 1;
    }
}
