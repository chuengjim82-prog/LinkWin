IF DB_NAME()<>N'LinkWinBzss' THROW 51000,'Wrong database',1;
IF OBJECT_ID('dbo.tb_Order_MasarMsgOutbox') IS NULL
    CREATE TABLE dbo.tb_Order_MasarMsgOutbox(
        Id int IDENTITY PRIMARY KEY, OrderId int NOT NULL, WaybillId int NOT NULL, WaybillNo nvarchar(255),
        UserId int NOT NULL, ResultCode varchar(40) NOT NULL, SeenAt datetime2(3),
        CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME(), ReadAt datetime2(3));
GO
-- Only pending events live in Bzss. Serialize delivery so registration closes earlier alerts.
CREATE OR ALTER PROCEDURE dbo.usp_Order_DeliverMasar @Batch int=50 AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    DECLARE @app int,@id int,@order int,@bill int,@no nvarchar(255),@user int,@code varchar(40),
        @seen datetime2(3),@created datetime2(3),@read datetime2(3),@msg int,@orderNo nvarchar(100),
        @key varchar(200),@type tinyint,@priority tinyint,@payload nvarchar(max),@route nvarchar(500),
        @title nvarchar(200),@content nvarchar(2000),@users varchar(30),@msgCode varchar(100);
    WHILE @Batch>0
    BEGIN
        BEGIN TRANSACTION;
        SET @id=NULL;
        SELECT TOP(1) @id=Id,@order=OrderId,@bill=WaybillId,@no=ISNULL(WaybillNo,N''),@user=UserId,
            @code=ResultCode,@seen=SeenAt,@created=CreateTime,@read=ReadAt
        FROM dbo.tb_Order_MasarMsgOutbox WITH(UPDLOCK,HOLDLOCK) ORDER BY Id;
        IF @id IS NULL
        BEGIN
            COMMIT;
            BREAK;
        END;
        SET @app=(SELECT Id FROM LinkWinBase.dbo.tb_Auth_AppsInfo WHERE AppsCode='BZSS' AND IsDeleted=0);
        IF ISNULL(@app,0)<=0 OR @user<=0 THROW 51002,'Missing MASAR app or recipient',1;
        SET @orderNo=(SELECT OrderNo FROM dbo.tb_Order_BaseInfo WHERE Id=@order);
        SET @key=CONCAT(@order,':',@bill,':',CONVERT(varchar(64),HASHBYTES('SHA2_256',@no),2),':',
            CONVERT(varchar(30),@seen,126),':',@user);
        SET @msgCode='Order.Masar.'+@code;
        SET @type=CASE WHEN @code='Registered' THEN 2 WHEN @code IN ('Confirm','Documents','Costs','Blocked') THEN 3 ELSE 4 END;
        SET @priority=IIF(@type=2,1,IIF(@type=3,2,3));
        SET @title=CONCAT(N'MASAR · ',@orderNo);
        SET @content=CONCAT(@no,N' · ',@code);
        SET @payload=(SELECT @bill waybillId,@no bill,CONVERT(varchar(30),@seen,126)+'Z' seenAt,
            CONVERT(varchar(30),DATEADD(hour,24,@seen),126)+'Z' deadlineAt FOR JSON PATH,WITHOUT_ARRAY_WRAPPER);
        SET @route=CONCAT('/order/sea-order?declare=',@order);
        SET @users=CONCAT('[',@user,']');
        EXEC LinkWinBase.dbo.usp_Msg_Send @app,@msgCode,@type,@priority,@title,@content,@users,@key,
            'tb_Order_BaseInfo',@order,@orderNo,@route,@payload,@Created=@created,@MessageId=@msg OUTPUT;
        IF NOT EXISTS(SELECT 1 FROM LinkWinBase.dbo.tb_Msgs_Receiver WHERE MessageId=@msg AND UserId=@user)
            THROW 51003,'MASAR recipient mismatch',1;
        IF @read IS NOT NULL
            UPDATE LinkWinBase.dbo.tb_Msgs_Receiver SET IsRead=1,ReadAt=@read
            WHERE MessageId=@msg AND UserId=@user AND IsRead=0;
        IF @code='Registered'
            UPDATE r SET IsHandled=1,HandledAt=@created,UpdaterId=0,UpdaterNic='MASAR',UpdateTime=SYSUTCDATETIME()
            FROM LinkWinBase.dbo.tb_Msgs_Receiver r JOIN LinkWinBase.dbo.tb_Msgs_Message m ON m.Id=r.MessageId
            WHERE m.AppsId=@app AND m.BizTable='tb_Order_BaseInfo' AND m.BizId=@order AND m.MsgCode LIKE 'Order.Masar.%'
              AND m.MsgTypei IN (3,4) AND r.IsHandled=0 AND m.CreateTime<=@created
              AND JSON_VALUE(m.Payload,'$.waybillId')=CONVERT(varchar(12),@bill) AND JSON_VALUE(m.Payload,'$.bill')=@no;
        DELETE dbo.tb_Order_MasarMsgOutbox WHERE Id=@id;
        COMMIT;
        SET @Batch-=1;
    END;
END;
