namespace LinkWin.Repo.Base.Msg;

public sealed partial class MessageRepository
{
    // Count the original recipient snapshot, including personal soft deletes.
    public Task<List<Dictionary<string, object?>>> History(int? app, int? kind, int? priority, string keyword,
        string receiver, DateTime? start, DateTime? end, int skip, int size, CancellationToken ct) =>
        Query("""
            WITH page AS (
                SELECT m.Id,m.AppsId,m.MsgCode,m.Title,m.Content,m.MsgTypei,m.Priorityi,m.BizTable,m.BizId,
                    m.BizNo,m.BeginAt,m.ExpireAt,m.CreatorNic,m.CreateTime,COUNT(*) OVER() total
                FROM dbo.tb_Msgs_Message m
                WHERE m.IsDeleted=0 AND (@app IS NULL OR m.AppsId=@app)
                  AND (@kind IS NULL OR m.MsgTypei=@kind) AND (@priority IS NULL OR m.Priorityi=@priority)
                  AND (@start IS NULL OR m.CreateTime>=@start) AND (@end IS NULL OR m.CreateTime<@end)
                  AND (@keyword='' OR CHARINDEX(@keyword,m.Title)>0 OR CHARINDEX(@keyword,m.Content)>0
                    OR CHARINDEX(@keyword,m.BizNo)>0 OR CHARINDEX(@keyword,m.MsgCode)>0)
                  AND (@receiver='' OR EXISTS(
                    SELECT 1 FROM dbo.tb_Msgs_Receiver r LEFT JOIN dbo.tb_Auth_User u ON u.Id=r.UserId
                    WHERE r.MessageId=m.Id AND (r.UserId=TRY_CONVERT(int,@receiver)
                        OR CHARINDEX(@receiver,u.UserName)>0 OR CHARINDEX(@receiver,u.NickName)>0)))
                ORDER BY m.CreateTime DESC,m.Id DESC OFFSET @skip ROWS FETCH NEXT @size ROWS ONLY
            )
            SELECT p.Id id,p.AppsId appsId,p.MsgCode msgCode,p.Title title,p.Content content,p.MsgTypei msgTypei,
                p.Priorityi priorityi,p.BizTable bizTable,p.BizId bizId,p.BizNo bizNo,p.BeginAt beginAt,p.ExpireAt expireAt,
                p.CreatorNic sender,p.CreateTime createTime,p.total,x.recipients,x.readCount,x.handledCount
            FROM page p CROSS APPLY (
                SELECT COUNT(*) recipients,COUNT(CASE WHEN IsRead=1 THEN 1 END) readCount,
                    COUNT(CASE WHEN IsHandled=1 THEN 1 END) handledCount
                FROM dbo.tb_Msgs_Receiver WHERE MessageId=p.Id
            ) x ORDER BY p.CreateTime DESC,p.Id DESC
            """, new { app, kind, priority, keyword, receiver, start, end, skip, size }, ct);

    public Task<List<Dictionary<string, object?>>> Receivers(int id, int skip, int size, CancellationToken ct) =>
        Query("""
            SELECT r.UserId id,u.UserName userName,u.NickName nickName,r.IsRead isRead,r.ReadAt readAt,
                r.IsHandled isHandled,r.HandledAt handledAt,r.IsDeleted isDeleted,r.DeleteTime deleteTime,
                COUNT(*) OVER() total
            FROM dbo.tb_Msgs_Receiver r JOIN dbo.tb_Msgs_Message m ON m.Id=r.MessageId AND m.IsDeleted=0
            LEFT JOIN dbo.tb_Auth_User u ON u.Id=r.UserId
            WHERE r.MessageId=@id ORDER BY r.UserId OFFSET @skip ROWS FETCH NEXT @size ROWS ONLY
            """, new { id, skip, size }, ct);

    public Task<List<Dictionary<string, object?>>> Choices(string kind, int app, string keyword, CancellationToken ct) =>
        Query(kind switch
        {
            "apps" => """
                SELECT Id value,CONCAT(NameLtCn,' (',AppsCode,')') label FROM dbo.tb_Auth_AppsInfo
                WHERE IsDeleted=0 ORDER BY SortIndex,Id
                """,
            "users" => """
                DECLARE @today date=GETDATE();
                SELECT TOP(50) u.Id value,CONCAT(u.NickName,' (',u.UserName,')') label FROM dbo.tb_Auth_User u
                WHERE u.IsDeleted=0 AND u.IsActived=1 AND (@keyword='' OR CHARINDEX(@keyword,u.NickName)>0
                    OR CHARINDEX(@keyword,u.UserName)>0 OR u.Id=TRY_CONVERT(int,@keyword))
                  AND (@app=0 OR u.IsAdmin=1 OR EXISTS(SELECT 1 FROM dbo.tb_Auth_AppsUser a
                    WHERE a.UserId=u.Id AND a.AppsId=@app AND a.IsDeleted=0 AND (a.BegDate IS NULL OR a.BegDate<=@today)
                      AND (a.EndDate IS NULL OR a.EndDate>=@today)))
                ORDER BY u.UserName,u.Id
                """,
            "roles" => """
                SELECT TOP(50) r.Id value,CONCAT(a.AppsCode,' · ',r.NameLtCn,' #',r.Id) label
                FROM dbo.tb_Auth_CrudRole r JOIN dbo.tb_Auth_AppsInfo a ON a.Id=r.AppsId AND a.IsDeleted=0
                WHERE r.IsActived=1 AND r.IsDeleted=0 AND (@app=0 OR r.AppsId=@app)
                  AND (@keyword='' OR CHARINDEX(@keyword,r.NameLtCn)>0 OR CHARINDEX(@keyword,r.RoleCode)>0)
                ORDER BY r.NameLtCn,r.Id
                """,
            "departments" => """
                SELECT TOP(50) Id value,CONCAT(NameLtCn,' (',DeptCode,')') label FROM dbo.tb_Auth_Department
                WHERE IsActived=1 AND IsDeleted=0 AND (@keyword='' OR CHARINDEX(@keyword,NameLtCn)>0 OR CHARINDEX(@keyword,DeptCode)>0)
                ORDER BY NameLtCn,Id
                """,
            _ => throw new ArgumentOutOfRangeException(nameof(kind))
        }, new { app, keyword }, ct);
}
