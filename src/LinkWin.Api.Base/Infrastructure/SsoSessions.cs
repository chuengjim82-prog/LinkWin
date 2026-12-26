using LinkWin.Core.Dtos;
using Microsoft.Extensions.Configuration;
using System.Security.Cryptography;
using LinkWin.Ent.Base.Auth;
using Microsoft.Data.SqlClient;

namespace LinkWin.Api.Base.Infrastructure;

public record AppGrant(string AppsCode, string AppsName,
    [property: System.Text.Json.Serialization.JsonIgnore] bool IsAdmin, int Id, string? WebUrl,
    [property: System.Text.Json.Serialization.JsonIgnore] int? Preference = null,
    [property: System.Text.Json.Serialization.JsonIgnore] int NameLtId = 0,
    [property: System.Text.Json.Serialization.JsonIgnore] bool AppAdmin = false,
    [property: System.Text.Json.Serialization.JsonIgnore] int AvatarId = 0);
public record RefreshCookie(Guid Id, byte[] Hash);

public sealed class SsoSessions(IConfiguration config)
{
    private SqlConnection Connection() => new(config["Db:Base"]);
    private const string Active = "IsRevoked=0 AND ExpireTime>SYSUTCDATETIME()";
    private const string Matches = """
        SessionId=@id AND (RefreshTokenHash=@hash OR
        (PreviousHash=@hash AND RotatedAt>DATEADD(second,-30,SYSUTCDATETIME())))
        """;

    public static RefreshCookie? Parse(string? raw)
    {
        if (raw is not { Length: 97 } || raw[32]!='.' ||
            !Guid.TryParseExact(raw[..32],"N",out var id)) return null;
        try { return new(id, SHA256.HashData(Convert.FromHexString(raw[33..]))); }
        catch (FormatException) { return null; }
    }

    public async Task<List<AppGrant>> Grants(int userId, Guid? session = null, bool includeLinkedApps = false)
    {
        await using var db = Connection();
        await db.OpenAsync();
        using var cmd = db.CreateCommand();
        cmd.CommandText = """
            DECLARE @today date=CONVERT(date,GETDATE());
            SELECT COALESCE(a.AppsCode,''),COALESCE(a.AppsCode,''),u.IsAdmin,a.Id,a.WebUrl,u.[Language],a.NameLtId,
                CONVERT(bit,ISNULL(g.AppAdmin,0)),u.AvatarId
            FROM dbo.tb_Auth_AppsInfo a CROSS JOIN dbo.tb_Auth_User u
            OUTER APPLY (SELECT MAX(CONVERT(int,au.IsAdmin)) AppAdmin FROM dbo.tb_Auth_AppsUser au
                WHERE au.UserId=u.Id AND au.AppsId=a.Id AND au.IsDeleted=0
                AND (au.BegDate IS NULL OR au.BegDate<=@today)
                AND (au.EndDate IS NULL OR au.EndDate>=@today)) g
            WHERE a.IsDeleted=0 AND (@includeLinkedApps=1 OR a.AppsCode IN ('BASE','BZSS'))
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
        var list = new List<AppGrant>();
        while (await reader.ReadAsync())
            list.Add(new(reader.GetString(0).ToUpperInvariant(), reader.GetString(1),
                reader.GetBoolean(2), Convert.ToInt32(reader[3]), reader.IsDBNull(4) ? null : reader.GetString(4),
                reader.IsDBNull(5) ? null : Convert.ToInt32(reader[5]), reader.GetInt32(6), reader.GetBoolean(7), reader.GetInt32(8)));
        return list;
    }

    public static AppGrant Require(List<AppGrant> grants, string code)
    {
        return grants.FirstOrDefault(a => a.AppsCode == code) ?? throw new BusinessException("当前账号未获该系统授权", ApiCodes.Forbidden);
    }

    public async Task<string> Create(User user, Guid id, RefreshCookie? prior)
    {
        var token = RandomNumberGenerator.GetBytes(32);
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
        cmd.Parameters.AddWithValue("@id",prior?.Id ?? Guid.Empty);
        cmd.Parameters.AddWithValue("@hash",prior?.Hash ?? new byte[32]);
        cmd.Parameters.AddWithValue("@sid",id);
        cmd.Parameters.AddWithValue("@uid",user.Id);
        cmd.Parameters.AddWithValue("@salt",user.PwdSalt);
        cmd.Parameters.AddWithValue("@new",SHA256.HashData(token));
        try { await cmd.ExecuteNonQueryAsync(); }
        catch (SqlException e) when (e.Number == 51001) { throw new BusinessException("账号发生变化，请重新登录", ApiCodes.Unauthorized); }
        return $"{id:N}.{Convert.ToHexString(token)}";
    }

    public async Task<(User User, string? Cookie, DateTime Expiry, AppGrant Grant)> Refresh(RefreshCookie cookie,string code)
    {
        await using var db = Connection();
        await db.OpenAsync();
        using var cmd = db.CreateCommand();
        cmd.Parameters.AddWithValue("@id",cookie.Id);
        cmd.Parameters.AddWithValue("@hash",cookie.Hash);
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
        var grant = Require(await Grants(user.Id,cookie.Id),code);
        // Only one concurrent tab rotates. Other responses must never overwrite the new cookie.
        var token = RandomNumberGenerator.GetBytes(32);
        cmd.Parameters.AddWithValue("@new",SHA256.HashData(token));
        cmd.CommandText = $"""
            UPDATE dbo.tb_Auth_UserSession
            SET PreviousHash=RefreshTokenHash,RefreshTokenHash=@new,
                RotatedAt=SYSUTCDATETIME(),LastActiveTime=SYSUTCDATETIME()
            WHERE SessionId=@id AND RefreshTokenHash=@hash AND {Active}
              AND RotatedAt<=DATEADD(second,-30,SYSUTCDATETIME())
            """;
        if (await cmd.ExecuteNonQueryAsync()==1)
            return (user,$"{cookie.Id:N}.{Convert.ToHexString(token)}",expiry,grant);
        cmd.CommandText = $"SELECT 1 FROM dbo.tb_Auth_UserSession WHERE {Matches} AND {Active}";
        if (await cmd.ExecuteScalarAsync() == null) throw new BusinessException("登录已过期", ApiCodes.Unauthorized);
        return (user,null,expiry,grant);
    }

    public async Task Revoke(RefreshCookie? cookie, int? allForUser = null)
    {
        if (cookie == null && allForUser == null) return;
        await using var db = Connection();
        await db.OpenAsync();
        using var cmd = db.CreateCommand();
        cmd.CommandText = "UPDATE dbo.tb_Auth_UserSession SET IsRevoked=1,RevokedTime=SYSUTCDATETIME() WHERE IsRevoked=0 AND " +
            (allForUser.HasValue ? "UserId=@uid" : Matches);
        if (allForUser.HasValue) cmd.Parameters.AddWithValue("@uid",allForUser.Value);
        else
        {
            cmd.Parameters.AddWithValue("@id",cookie!.Id);
            cmd.Parameters.AddWithValue("@hash",cookie.Hash);
        }
        await cmd.ExecuteNonQueryAsync();
    }
}
