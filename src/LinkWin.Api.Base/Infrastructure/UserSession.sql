SET XACT_ABORT ON;
BEGIN TRANSACTION;
IF OBJECT_ID(N'dbo.tb_Auth_UserSession', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.tb_Auth_UserSession (
        Id bigint IDENTITY PRIMARY KEY,
        SessionId uniqueidentifier NOT NULL UNIQUE,
        UserId bigint NOT NULL,
        RefreshTokenHash binary(32) NOT NULL,
        PreviousHash binary(32) NULL,
        RotatedAt datetime2 NOT NULL,
        LoginTime datetime2 NOT NULL DEFAULT SYSUTCDATETIME(),
        LastActiveTime datetime2 NOT NULL DEFAULT SYSUTCDATETIME(),
        ExpireTime datetime2 NOT NULL,
        IsRevoked bit NOT NULL DEFAULT 0,
        RevokedTime datetime2 NULL
    );
    CREATE INDEX IX_UserSession_User ON dbo.tb_Auth_UserSession(UserId, IsRevoked);
    CREATE INDEX IX_UserSession_Expiry ON dbo.tb_Auth_UserSession(ExpireTime);
END;
COMMIT;
