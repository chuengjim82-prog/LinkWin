using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;

namespace LinkWin.Repo.Base.Msg;

public sealed partial class MessageRepository(IConfiguration config) : IMessageRepository
{
    const string Scope = " i.UserId=@uid AND @uid>0 AND @app>0 AND (i.AppsId=0 OR i.AppsId=@app) ";

    async Task<List<Dictionary<string, object?>>> Query(string sql, object args, CancellationToken ct)
    {
        await using var db = new SqlConnection(config["Db:Base"]);
        await db.OpenAsync(ct);
        await using var cmd = new SqlCommand(sql, db);
        foreach (var p in args.GetType().GetProperties())
            cmd.Parameters.AddWithValue("@" + p.Name, p.GetValue(args) ?? DBNull.Value);
        await using var reader = await cmd.ExecuteReaderAsync(ct);
        List<Dictionary<string, object?>> rows = [];
        while (await reader.ReadAsync(ct))
        {
            Dictionary<string, object?> row = [];
            for (var i = 0; i < reader.FieldCount; i++)
                row[reader.GetName(i)] = reader.IsDBNull(i) ? null : reader.GetValue(i) is DateTime dt
                    ? DateTime.SpecifyKind(dt, DateTimeKind.Utc) : reader.GetValue(i);
            rows.Add(row);
        }
        return rows;
    }

    public Task<List<Dictionary<string, object?>>> Inbox(int app, int uid, string filter, int page, int size, CancellationToken ct)
    {
        var where = " FROM dbo.vw_Msg_Inbox i WHERE " + Scope;
        if (filter == "count")
            return Query("SELECT COUNT(*) unread" + where + " AND i.IsRead=0", new { app, uid }, ct);
        where += filter switch
        {
            "unread" => " AND i.IsRead=0",
            "todo" => " AND i.MsgTypei=3 AND i.IsHandled=0",
            "alert" => " AND i.MsgTypei=4",
            _ => ""
        };
        return Query("""
            SELECT i.MessageId id,i.AppsId appsId,i.MsgCode msgCode,i.MsgTypei msgTypei,i.Priorityi priorityi,
              i.Title title,i.Content content,i.BizTable bizTable,i.BizId bizId,i.BizNo bizNo,i.RoutePath routePath,
              i.Payload payload,i.BeginAt beginAt,i.CreateTime createTime,i.IsRead isRead,i.ReadAt readAt,
              i.IsHandled isHandled,i.HandledAt handledAt,COUNT(*) OVER() total
            """ + where + " ORDER BY i.BeginAt DESC,i.MessageId DESC OFFSET @skip ROWS FETCH NEXT @size ROWS ONLY",
            new { app, uid, skip = (page - 1) * size, size }, ct);
    }

    public async Task<bool> Change(int app, int uid, string nic, int id, string action, CancellationToken ct)
    {
        var set = action switch
        {
            "read" or "read-all" => "IsRead=1,ReadAt=ISNULL(r.ReadAt,@now)",
            "handle" => "IsHandled=1,HandledAt=ISNULL(r.HandledAt,@now)",
            "delete" => "IsDeleted=1,DeleteTime=@now,DeleterId=@uid,DeleterNic=@nic",
            _ => throw new ArgumentOutOfRangeException(nameof(action))
        };
        var condition = action == "read-all" ? " AND i.IsRead=0" : " AND i.MessageId=@id";
        if (action == "handle") condition += " AND i.MsgTypei IN (3,4)";
        var rows = await Query($"""
            DECLARE @now datetime2(3)=SYSUTCDATETIME();
            UPDATE r SET {set},UpdaterId=@uid,UpdaterNic=@nic,UpdateTime=@now
            FROM dbo.tb_Msgs_Receiver r JOIN dbo.vw_Msg_Inbox i ON i.Id=r.Id WHERE {Scope}{condition};
            SELECT @@ROWCOUNT affected;
            """, new { app, uid, nic, id }, ct);
        return action == "read-all" || (int)rows[0]["affected"]! > 0;
    }

    public async Task<int> Send(string json, int uid, string nic, CancellationToken ct)
    {
        var rows = await Query("""
            SET XACT_ABORT ON;
            BEGIN TRANSACTION;
            DECLARE @today date=GETDATE(),@app int=JSON_VALUE(@json,'$.AppsId'),@users nvarchar(max),@id int;
            IF @app=0 OR EXISTS(SELECT 1 FROM dbo.tb_Auth_AppsInfo WHERE Id=@app AND IsDeleted=0)
            BEGIN
                ;WITH targets AS (
                    SELECT Id uid FROM dbo.tb_Auth_User WHERE JSON_VALUE(@json,'$.AllUsers')='true'
                    UNION
                    SELECT CONVERT(int,value) uid FROM OPENJSON(@json,'$.UserIds')
                    UNION
                    SELECT ru.AuthUserId FROM dbo.tb_Auth_CrudRoleUser ru
                    JOIN dbo.tb_Auth_CrudRole a ON a.Id=ru.CrudRoleId AND a.IsDeleted=0 AND a.IsActived=1
                    WHERE ru.IsDeleted=0 AND (@app=0 OR a.AppsId=@app)
                      AND (ru.BegDate IS NULL OR ru.BegDate<=@today) AND (ru.EndDate IS NULL OR ru.EndDate>=@today)
                      AND a.Id IN (SELECT value FROM OPENJSON(@json,'$.RoleIds'))
                    UNION
                    SELECT e.AuthUserId FROM dbo.tb_Auth_DeptEmpl de
                    JOIN dbo.tb_Auth_Department d ON d.Id=de.DeptId AND d.IsDeleted=0 AND d.IsActived=1
                    JOIN dbo.tb_Auth_Employee e ON e.Id=de.EmpId AND e.IsDeleted=0
                    WHERE de.IsDeleted=0 AND de.IsActived=1 AND (de.BegDate IS NULL OR de.BegDate<=@today)
                      AND (de.EndDate IS NULL OR de.EndDate>=@today)
                      AND d.Id IN (SELECT value FROM OPENJSON(@json,'$.DeptIds'))
                )
                SELECT @users='['+STRING_AGG(CONVERT(varchar(max),u.Id),',')+']'
                FROM targets t JOIN dbo.tb_Auth_User u ON u.Id=t.uid AND u.IsDeleted=0 AND u.IsActived=1
                WHERE @app=0 OR u.IsAdmin=1 OR EXISTS(SELECT 1 FROM dbo.tb_Auth_AppsUser a
                    WHERE a.UserId=u.Id AND a.AppsId=@app AND a.IsDeleted=0 AND (a.BegDate IS NULL OR a.BegDate<=@today)
                      AND (a.EndDate IS NULL OR a.EndDate>=@today));
            END;
            IF @users IS NOT NULL
            BEGIN
                DECLARE @code varchar(100)=JSON_VALUE(@json,'$.MsgCode'),@type tinyint=JSON_VALUE(@json,'$.MsgTypei'),
                    @priority tinyint=JSON_VALUE(@json,'$.Priorityi'),@title nvarchar(200)=JSON_VALUE(@json,'$.Title'),
                    @content nvarchar(2000)=JSON_VALUE(@json,'$.Content'),@key varchar(200)=JSON_VALUE(@json,'$.UniqueKey'),
                    @start datetime2(3)=JSON_VALUE(@json,'$.BeginAt'),@end datetime2(3)=JSON_VALUE(@json,'$.ExpireAt'),
                    @route nvarchar(500)=JSON_VALUE(@json,'$.RoutePath'),@biz varchar(100)=JSON_VALUE(@json,'$.BizTable'),
                    @bid int=JSON_VALUE(@json,'$.BizId'),@no nvarchar(100)=JSON_VALUE(@json,'$.BizNo');
                EXEC dbo.usp_Msg_Send @app,@code,@type,@priority,@title,@content,@users,@key,@biz,@bid,@no,@route,
                    @BeginAt=@start,@ExpireAt=@end,@CreatorId=@uid,@CreatorNic=@nic,@MessageId=@id OUTPUT;
            END;
            COMMIT;
            SELECT ISNULL(@id,0) id;
            """, new { json, uid, nic }, ct);
        return (int)rows[0]["id"]!;
    }
}
