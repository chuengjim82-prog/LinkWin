using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial class UserRepository
{
    private sealed class AvatarFile
    {
        public string? FileType { get; set; }
        public long? FileSize { get; set; }
    }

    public async Task SetMyAvatarAsync(int avatarId, CancellationToken ct)
    {
        var id = Current.UserId;
        using var unit = Fsql.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        var row = await Fsql.Select<User>().WithTransaction(tx)
            .Where(x => x.Id == id && x.IsActived && !x.IsDeleted).ForUpdate().FirstAsync(ct)
            ?? throw new BusinessException("用户不存在或已停用", ApiCodes.Forbidden);

        // 文件编号来自客户端，绑定前重新核对文件归属、目录和状态。
        var files = await Fsql.Ado.QueryAsync<AvatarFile>(tx, """
            SELECT f.FileType, f.FileSize
            FROM LinkWinFile.dbo.tb_File_FormFile f WITH (HOLDLOCK)
            JOIN LinkWinFile.dbo.tb_File_FileArea a WITH (HOLDLOCK) ON a.Id = f.FileAreaId
            WHERE f.Id = @avatarId AND f.OwnerId = @id AND ISNULL(f.IsDeleted, 0) = 0
                AND ISNULL(a.IsDeleted, 0) = 0 AND a.AppName = @app AND a.AreaName = @area AND a.OwnerKey = @owner
            """, new { avatarId, id, app = UserAvatar.App, area = UserAvatar.Area, owner = UserAvatar.Owner }, ct);
        if (files.Count != 1 || !UserAvatar.IsImage(files[0].FileType, files[0].FileSize))
            throw new BusinessException("头像文件无效或不属于当前用户", ApiCodes.Forbidden);

        var oldId = row.AvatarId;
        if (oldId == avatarId) return;
        var before = AuditChanges.CaptureBefore(row);
        row.AvatarId = avatarId;
        row.UpdaterId = id;
        row.UpdaterNic = Current.UserNic;
        row.UpdateTime = DateTime.UtcNow;
        if (await Fsql.Update<User>().WithTransaction(tx).SetSource(row)
            .UpdateColumns(x => new { x.AvatarId, x.UpdaterId, x.UpdaterNic, x.UpdateTime })
            .ExecuteAffrowsAsync(ct) != 1) throw new BusinessException("保存头像失败");
        if (oldId > 0) await RetireAvatarAsync(tx, id, oldId, avatarId, ct);
        unit.Commit();
        AuditChanges.Record(before, row);
    }

    // 仅清理锁定用户行中被替换的文件。新头像、旧文件软删除和删除任务一起提交或回滚。
    private Task RetireAvatarAsync(System.Data.Common.DbTransaction tx, int id, int oldId, int avatarId, CancellationToken ct)
        => Fsql.Ado.ExecuteNonQueryAsync(tx, """
            DECLARE @now datetime2(3) = SYSUTCDATETIME();
            DECLARE @removed TABLE (FileId bigint, BucketName nvarchar(100), ObjectKey nvarchar(500));
            UPDATE f SET IsDeleted = 1, DeleterId = @id, DeleterNic = @nick, DeleteTime = @now
            OUTPUT inserted.Id, b.BucketName,
                CASE WHEN NULLIF(TRIM(inserted.FileNameN), '') IS NOT NULL THEN
                    CONCAT(TRIM(a.AppName), '/', TRIM(a.AreaName), '/', TRIM(a.OwnerKey), '/', inserted.OwnerId, '/', inserted.FileNameN) END
                INTO @removed
            FROM LinkWinFile.dbo.tb_File_FormFile f
            JOIN LinkWinFile.dbo.tb_File_FileArea a ON a.Id = f.FileAreaId
            LEFT JOIN LinkWinFile.dbo.tb_File_Bucket b ON b.Id = a.BucketId
            WHERE f.Id = @oldId AND f.OwnerId = @id AND ISNULL(f.IsDeleted, 0) = 0
                AND a.AppName = @app AND a.AreaName = @area AND a.OwnerKey = @owner
                AND ISNULL(a.IsDeleted, 0) = 0
                AND (NULLIF(TRIM(f.FileNameN), '') IS NULL OR NULLIF(TRIM(b.BucketName), '') IS NOT NULL)
                AND NOT EXISTS (SELECT 1 FROM dbo.tb_Auth_User WHERE AvatarId = @oldId AND IsDeleted = 0)
                AND NOT EXISTS (SELECT 1 FROM LinkWinFile.dbo.tb_File_FormFile n
                    WHERE n.Id = @avatarId AND n.FileNameN = f.FileNameN AND NULLIF(TRIM(f.FileNameN), '') IS NOT NULL);

            INSERT LinkWinFile.dbo.tb_File_DeleteTask
                (FileId, BucketName, ObjectKey, RouteHash, CreateTime, NextAttemptUtc, Attempts)
            SELECT FileId, BucketName, ObjectKey, @pending, @now, @now, 0
            FROM @removed WHERE ObjectKey IS NOT NULL;
            """, new
            {
                id, oldId, avatarId, nick = Current.UserNic,
                app = UserAvatar.App, area = UserAvatar.Area, owner = UserAvatar.Owner,
                pending = UserAvatar.PendingDeleteRoute
            }, ct);
}
