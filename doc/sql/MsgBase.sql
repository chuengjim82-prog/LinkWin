-- AppsId -> tb_Auth_AppsInfo.Id (0 = all authorized applications).
-- MessageId -> tb_Msgs_Message.Id, UserId -> tb_Auth_User.Id. All times UTC.
SET XACT_ABORT ON;
IF DB_NAME()<>N'LinkWinBase' THROW 51000,'Wrong database',1;
IF OBJECT_ID('dbo.tb_Msg_Message','U') IS NOT NULL OR OBJECT_ID('dbo.tb_Msg_Receiver','U') IS NOT NULL
    THROW 51000,'Run MsgRename.sql before upgrading existing message tables',1;
BEGIN TRANSACTION;
IF OBJECT_ID('dbo.tb_Msgs_Message') IS NULL
BEGIN
    CREATE TABLE dbo.tb_Msgs_Message(
    Id int IDENTITY PRIMARY KEY, AppsId int NOT NULL CHECK(AppsId>=0),
    MsgCode varchar(100) NOT NULL, MsgTypei tinyint NOT NULL CHECK(MsgTypei BETWEEN 1 AND 5),
    Priorityi tinyint NOT NULL CHECK(Priorityi BETWEEN 1 AND 3),
    Title nvarchar(200) NOT NULL, Content nvarchar(2000) NOT NULL,
    BizTable varchar(100), BizId int, BizNo nvarchar(100), RoutePath nvarchar(500),
    Payload nvarchar(max) CHECK(ISJSON(Payload)=1), UniqueKey varchar(200),
    BeginAt datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME(), ExpireAt datetime2(3),
    IsActived bit NOT NULL DEFAULT 1, Remark nvarchar(500),
    CreatorId int NOT NULL DEFAULT 0, CreatorNic nvarchar(100) NOT NULL DEFAULT N'system',
    CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME(), UpdaterId int, UpdaterNic nvarchar(100),
    UpdateTime datetime2(3), IsDeleted bit NOT NULL DEFAULT 0, DeleterId int, DeleterNic nvarchar(100),
    DeleteTime datetime2(3), RowVer rowversion, CHECK(ExpireAt>BeginAt));
    CREATE UNIQUE INDEX UX_Msg_Event ON dbo.tb_Msgs_Message(AppsId,MsgCode,UniqueKey)
        WHERE IsDeleted=0 AND UniqueKey IS NOT NULL;
    CREATE INDEX IX_Msg_Business ON dbo.tb_Msgs_Message(BizTable,BizId,MsgCode);
END;
IF OBJECT_ID('dbo.tb_Msgs_Receiver') IS NULL
BEGIN
    CREATE TABLE dbo.tb_Msgs_Receiver(
    Id int IDENTITY PRIMARY KEY, MessageId int NOT NULL, UserId int NOT NULL CHECK(UserId>0),
    IsRead bit NOT NULL DEFAULT 0, ReadAt datetime2(3), IsHandled bit NOT NULL DEFAULT 0, HandledAt datetime2(3),
    CreatorId int NOT NULL DEFAULT 0, CreatorNic nvarchar(100) NOT NULL DEFAULT N'system',
    CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME(), UpdaterId int, UpdaterNic nvarchar(100),
    UpdateTime datetime2(3), IsDeleted bit NOT NULL DEFAULT 0, DeleterId int, DeleterNic nvarchar(100),
    DeleteTime datetime2(3), RowVer rowversion, UNIQUE(MessageId,UserId));
    CREATE INDEX IX_Msg_Inbox ON dbo.tb_Msgs_Receiver(UserId,IsRead,MessageId DESC)
        INCLUDE(IsHandled) WHERE IsDeleted=0;
END;
COMMIT;
GO
CREATE OR ALTER PROCEDURE dbo.usp_Msg_Send
    @AppsId int, @MsgCode varchar(100), @MsgTypei tinyint, @Priorityi tinyint,
    @Title nvarchar(200), @Content nvarchar(2000), @Users nvarchar(max),
    @UniqueKey varchar(200)=NULL, @BizTable varchar(100)=NULL, @BizId int=NULL,
    @BizNo nvarchar(100)=NULL, @RoutePath nvarchar(500)=NULL, @Payload nvarchar(max)=NULL,
    @BeginAt datetime2(3)=NULL, @ExpireAt datetime2(3)=NULL, @CreatorId int=0,
    @CreatorNic nvarchar(100)=N'system', @Created datetime2(3)=NULL, @MessageId int OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    BEGIN TRANSACTION;
    SET @MessageId=NULL;
    IF @UniqueKey IS NOT NULL
        SELECT @MessageId=Id FROM dbo.tb_Msgs_Message WITH(UPDLOCK,HOLDLOCK)
        WHERE AppsId=@AppsId AND MsgCode=@MsgCode AND UniqueKey=@UniqueKey AND IsDeleted=0;
    IF @MessageId IS NULL
    BEGIN
        SET @Created=ISNULL(@Created,SYSUTCDATETIME());
        INSERT dbo.tb_Msgs_Message(AppsId,MsgCode,MsgTypei,Priorityi,Title,Content,BizTable,BizId,BizNo,
            RoutePath,Payload,UniqueKey,BeginAt,ExpireAt,CreatorId,CreatorNic,CreateTime)
        VALUES(@AppsId,@MsgCode,@MsgTypei,@Priorityi,@Title,@Content,@BizTable,@BizId,@BizNo,
            @RoutePath,@Payload,@UniqueKey,ISNULL(@BeginAt,@Created),@ExpireAt,@CreatorId,@CreatorNic,@Created);
        SET @MessageId=SCOPE_IDENTITY();
        INSERT dbo.tb_Msgs_Receiver(MessageId,UserId,CreatorId,CreatorNic,CreateTime)
        SELECT DISTINCT @MessageId,CONVERT(int,value),@CreatorId,@CreatorNic,@Created FROM OPENJSON(@Users);
        IF @@ROWCOUNT=0 THROW 51001,'Missing recipients',1;
    END;
    COMMIT;
END;
