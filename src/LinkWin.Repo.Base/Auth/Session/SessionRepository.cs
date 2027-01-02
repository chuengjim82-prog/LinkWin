using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Auth;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;

namespace LinkWin.Repo.Base.Auth;

public sealed class SessionRepository(IConfiguration config) : ISessionRepository
{
    private SqlConnection Connection() => new(config["Db:Base"]);
    private const string Active = "IsRevoked=0 AND ExpireTime>SYSUTCDATETIME()";
    private const string Matches = """
        SessionId=@id AND (RefreshTokenHash=@hash OR
        (PreviousHash=@hash AND RotatedAt>DATEADD(second,-30,SYSUTCDATETIME())))
        """;

    public async Task<List<SessionGrant>> GrantsAsync(int userId, Guid? session, bool includeLinkedApps)
    {
        await using var db = Connection();
        await db.OpenAsync();
        using var cmd = db.CreateCommand();
        cmd.CommandText = """
            DECLARE @today date=CONVERT(date,GETDATE());
            SELECT COALESCE(a.AppsCode,''),COALESCE(a.AppsCode,''),u.IsAdmin,a.Id,a.WebUrl,u.[Language],a.NameLtId,
                CONVERT(bit,ISNULL(g.AppAdmin,0)),u.AvatarId,u.[TimeZone],a.NameLtCn
            FROM dbo.tb_Auth_AppsInfo a CROSS JOIN dbo.tb_Auth_User u
            OUTER APPLY (SELECT MAX(CONVERT(int,au.IsAdmin)) AppAdmin FROM dbo.tb_Auth_AppsUser au
                WHERE au.UserId=u.Id AND au.AppsId=a.Id AND au.IsDeleted=0
                AND (au.BegDate IS NULL OR au.BegDate<=@today)
                AND (au.EndDate IS NULL OR au.EndDate>=@today)) g
            WHERE a.IsDeleted=0 AND (@includeLinkedApps=1 OR a.AppsCode IN ('BASE','BZSS','FMIS'))
            AND u.Id=@uid AND u.IsDeleted=0 AND u.IsActived=1
            AND (u.IsAdmin=1 OR g.AppAdmin IS NOT NULL)
            AND (@sid IS NULL OR EXISTS (SELECT 1 FROM dbo.tb_Auth_UserSession s
                WHERE s.SessionId=@sid AND s.UserId=u.Id AND s.IsRevoked=0 AND s.ExpireTime>SYSUTCDATETIME()))
            ORDER BY COALESCE(a.SortIndex, 0), a.Id
            """;
        cmd.Parameters.AddWithValue("@uid",userId);
        cmd.Parameters.Add("@includeLinkedApps",System.Data.SqlDbType.Bit).Value = includeLinkedApps;
        cmd.Parameters.Add("@sid",System.Data.SqlDbType.UniqueIdentifier).Value = (object?)session ?? DBNull.Value;
        using var reader = await cmd.ExecuteReaderAsync();
        var list = new List<SessionGrant>();
        while (await reader.ReadAsync())
            list.Add(new(reader.GetString(0).ToUpperInvariant(), reader.GetString(1),
                reader.GetBoolean(2), Convert.ToInt32(reader[3]), reader.IsDBNull(4) ? null : reader.GetString(4),
                reader.IsDBNull(5) ? null : Convert.ToInt32(reader[5]), reader.GetInt32(6), reader.GetBoolean(7), reader.GetInt32(8),
                reader.IsDBNull(9) ? null : reader.GetString(9), reader.IsDBNull(10) ? null : reader.GetString(10)));
        return list;
    }

    public async Task CreateAsync(User user, Guid id, Guid? priorId, byte[]? priorHash, byte[] newHash)
    {
        await using var db = Connection();
        await db.OpenAsync();
        using var cmd = db.CreateCommand();
        cmd.CommandText = $"""
            SET XACT_ABORT ON;
            BEGIN TRAN;
            IF NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_User WITH(UPDLOCK,HOLDLOCK)
                WHERE Id=@uid AND IsActived=1 AND IsDeleted=0 AND PwdSalt=@salt)
                THROW 51001,'Account changed',1;
            UPDATE dbo.tb_Auth_UserSession SET IsRevoked=1,RevokedTime=SYSUTCDATETIME()
                WHERE {Matches} AND {Active};
            INSERT dbo.tb_Auth_UserSession(SessionId,UserId,RefreshTokenHash,RotatedAt,ExpireTime)
                VALUES(@sid,@uid,@new,SYSUTCDATETIME(),DATEADD(day,7,SYSUTCDATETIME()));
            COMMIT;
            """;
        cmd.Parameters.AddWithValue("@id",priorId ?? Guid.Empty);
        cmd.Parameters.AddWithValue("@hash",priorHash ?? new byte[32]);
        cmd.Parameters.AddWithValue("@sid",id);
        cmd.Parameters.AddWithValue("@uid",user.Id);
        cmd.Parameters.AddWithValue("@salt",user.PwdSalt);
        cmd.Parameters.AddWithValue("@new",newHash);
        try { await cmd.ExecuteNonQueryAsync(); }
        catch (SqlException e) when (e.Number == 51001) { throw new BusinessException("账号发生变化，请重新登录", ApiCodes.Unauthorized); }
    }

    public async Task<(User User, DateTime Expiry)> ReadAsync(Guid id, byte[] hash)
    {
        await using var db = Connection();
        await db.OpenAsync();
        using var cmd = db.CreateCommand();
        cmd.Parameters.AddWithValue("@id",id);
        cmd.Parameters.AddWithValue("@hash",hash);
        cmd.CommandText = $"""
            SELECT u.Id,u.UserName,u.NickName,s.ExpireTime FROM dbo.tb_Auth_User u
            JOIN dbo.tb_Auth_UserSession s ON u.Id=s.UserId
            WHERE u.IsDeleted=0 AND u.IsActived=1 AND {Matches} AND {Active}
            """;
        var user = new User();
        DateTime expiry;
        using (var reader = await cmd.ExecuteReaderAsync())
        {
            if (!await reader.ReadAsync()) throw new BusinessException("登录已过期", ApiCodes.Unauthorized);
            user.Id = Convert.ToInt32(reader[0]);
            user.UserName = reader.GetString(1);
            user.NickName = reader.GetString(2);
            expiry = DateTime.SpecifyKind(reader.GetDateTime(3),DateTimeKind.Utc);
        }
        return (user, expiry);
    }

    public async Task<bool> RotateAsync(Guid id, byte[] hash, byte[] newHash)
    {
        await using var db = Connection();
        await db.OpenAsync();
        using var cmd = db.CreateCommand();
        cmd.Parameters.AddWithValue("@id",id);
        cmd.Parameters.AddWithValue("@hash",hash);
        cmd.Parameters.AddWithValue("@new",newHash);
        cmd.CommandText = $"""
            UPDATE dbo.tb_Auth_UserSession
            SET PreviousHash=RefreshTokenHash,RefreshTokenHash=@new,
                RotatedAt=SYSUTCDATETIME(),LastActiveTime=SYSUTCDATETIME()
            WHERE SessionId=@id AND RefreshTokenHash=@hash AND {Active}
              AND RotatedAt<=DATEADD(second,-30,SYSUTCDATETIME())
            """;
        if (await cmd.ExecuteNonQueryAsync() == 1) return true;
        cmd.CommandText = $"SELECT 1 FROM dbo.tb_Auth_UserSession WHERE {Matches} AND {Active}";
        if (await cmd.ExecuteScalarAsync() == null) throw new BusinessException("登录已过期", ApiCodes.Unauthorized);
        return false;
    }

    public async Task RevokeAsync(Guid? id, byte[]? hash, int? allForUser)
    {
        if (id == null && allForUser == null) return;
        await using var db = Connection();
        await db.OpenAsync();
        using var cmd = db.CreateCommand();
        cmd.CommandText = "UPDATE dbo.tb_Auth_UserSession SET IsRevoked=1,RevokedTime=SYSUTCDATETIME() WHERE IsRevoked=0 AND " +
            (allForUser.HasValue ? "UserId=@uid" : Matches);
        if (allForUser.HasValue) cmd.Parameters.AddWithValue("@uid",allForUser.Value);
        else
        {
            cmd.Parameters.AddWithValue("@id",id);
            cmd.Parameters.AddWithValue("@hash",hash);
        }
        await cmd.ExecuteNonQueryAsync();
    }
}
