-- 在文件服务数据库执行。时间均为 UTC。发布 LinkWin.Api.File 前执行，可重复运行。
SET XACT_ABORT ON;
IF OBJECT_ID(N'dbo.tb_File_FormFile', N'U') IS NULL
    OR OBJECT_ID(N'dbo.tb_File_UploadSession', N'U') IS NULL
    THROW 50001, N'请切换到 LinkWin 文件数据库', 1;

BEGIN TRANSACTION;
IF OBJECT_ID(N'dbo.tb_File_DeleteTask', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.tb_File_DeleteTask
    (
        FileId bigint NOT NULL PRIMARY KEY,
        BucketName nvarchar(100) NOT NULL,
        ObjectKey nvarchar(500) NOT NULL,
        RouteHash varchar(64) NOT NULL,
        CreateTime datetime2(3) NOT NULL,
        NextAttemptUtc datetime2(3) NOT NULL,
        Attempts int NOT NULL DEFAULT 0,
        LastError nvarchar(200) NULL
    );
END;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.tb_File_DeleteTask')
               AND name = N'IX_File_DeleteTask_Due')
    CREATE INDEX IX_File_DeleteTask_Due ON dbo.tb_File_DeleteTask(NextAttemptUtc, FileId);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.tb_File_UploadSession')
               AND name = N'IX_File_UploadSession_Cleanup')
    CREATE INDEX IX_File_UploadSession_Cleanup ON dbo.tb_File_UploadSession(Status, ExpireTime, Id)
        INCLUDE (SessionKey);
COMMIT TRANSACTION;
