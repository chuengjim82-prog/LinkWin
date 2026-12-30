-- LinkWinBzss。先完成 Serv4ItemAttnKind、Serv4ItemAttnIds，配合 Serv5AttnMenu.sql 同一事务执行。
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET LOCK_TIMEOUT 10000;
IF DB_NAME() <> 'LinkWinBzss' THROW 51650, 'Expected LinkWinBzss', 1;
BEGIN TRY
    BEGIN TRAN;
    IF OBJECT_ID('dbo.tb_Base_Serv5Attn','U') IS NULL
        CREATE TABLE dbo.tb_Base_Serv5Attn(
            Id int IDENTITY PRIMARY KEY, ServKindId int NOT NULL, AttnType varchar(100) NOT NULL,
            NameLtId int NOT NULL, FileType varchar(50) NOT NULL, SortIndex int NOT NULL,
            NeExtract bit NOT NULL, OcrAction varchar(64) NULL, Remark varchar(255) NULL,
            IsDeleted bit NOT NULL, CreatorId bigint NOT NULL, CreatorNic varchar(50) NOT NULL, CreateTime datetime NOT NULL,
            UpdaterId bigint NULL, UpdaterNic varchar(50) NULL, UpdateTime datetime NULL,
            DeleterId bigint NULL, DeleterNic varchar(50) NULL, DeleteTime datetime NULL);
    IF COL_LENGTH('dbo.tb_Base_Serv4ItemAttn','ServAttnId') IS NULL
    BEGIN
        IF EXISTS (SELECT 1 FROM dbo.tb_Base_Serv5Attn WITH (TABLOCKX,HOLDLOCK))
            THROW 51651, 'Definitions already exist. Review mapping first.', 1;
        ALTER TABLE dbo.tb_Base_Serv5Attn ALTER COLUMN OcrAction varchar(64) NULL;
        IF COL_LENGTH('dbo.tb_Base_Serv5Attn','IsActived') IS NULL
            ALTER TABLE dbo.tb_Base_Serv5Attn ADD IsActived bit NOT NULL CONSTRAINT DF_Serv5Attn_Active DEFAULT 1;
        ALTER TABLE dbo.tb_Base_Serv4ItemAttn ADD ServTypeId int NOT NULL CONSTRAINT DF_Serv4ItemAttn_Type DEFAULT 0,
            ServAttnId int NULL;
        ALTER TABLE dbo.tb_Order_ServiceAttn ADD ServAttnId int NULL, ServStatusId int NULL,
            IsApplicable bit NOT NULL CONSTRAINT DF_OrderServiceAttn_Applicable DEFAULT 1;
        EXEC sys.sp_executesql N'
        IF EXISTS (SELECT 1 FROM dbo.tb_Base_Serv4ItemAttn WHERE NameLtId IS NULL OR DATALENGTH(AttnType)>50)
            THROW 51652, ''Missing attachment name or type too long for order'', 1;
        SET IDENTITY_INSERT dbo.tb_Base_Serv5Attn ON;
        INSERT dbo.tb_Base_Serv5Attn (Id,ServKindId,AttnType,NameLtId,FileType,SortIndex,NeExtract,OcrAction,Remark,
            IsDeleted,CreatorId,CreatorNic,CreateTime,UpdaterId,UpdaterNic,UpdateTime,DeleterId,DeleterNic,DeleteTime,IsActived)
        SELECT Id,ServKindId,AttnType,NameLtId,FileType,SortIndex,NeExtract,OcrAction,Remark,
            IsDeleted,CreatorId,CreatorNic,CreateTime,UpdaterId,UpdaterNic,UpdateTime,DeleterId,DeleterNic,DeleteTime,1
        FROM dbo.tb_Base_Serv4ItemAttn;
        SET IDENTITY_INSERT dbo.tb_Base_Serv5Attn OFF;
        UPDATE dbo.tb_Base_Serv4ItemAttn SET ServAttnId=Id;
        UPDATE a SET ServAttnId=r.ServAttnId, ServStatusId=r.ServStatusId
        FROM dbo.tb_Order_ServiceAttn a JOIN dbo.tb_Base_Serv4ItemAttn r ON r.Id=a.ServItemAttnId AND r.AttnType=a.AttnType;
        IF EXISTS (SELECT 1 FROM dbo.tb_Order_ServiceAttn WHERE ServAttnId IS NULL)
            THROW 51653, ''Unmatched order attachment'', 1;
        IF EXISTS (SELECT Id,ServKindId,AttnType,NameLtId,FileType,NeExtract,OcrAction FROM dbo.tb_Base_Serv4ItemAttn
            EXCEPT SELECT Id,ServKindId,AttnType,NameLtId,FileType,NeExtract,OcrAction FROM dbo.tb_Base_Serv5Attn)
            THROW 51654, ''Definition mismatch'', 1;
        ALTER TABLE dbo.tb_Base_Serv4ItemAttn ALTER COLUMN ServAttnId int NOT NULL;
        ALTER TABLE dbo.tb_Order_ServiceAttn ALTER COLUMN ServAttnId int NOT NULL;
        ALTER TABLE dbo.tb_Base_Serv4ItemAttn DROP COLUMN AttnType,NameLtId,FileType,NeExtract,OcrAction;
        -- 附件规则与订单快照均由写入端校验关联，保留唯一索引。
        CREATE UNIQUE INDEX UX_Serv5Attn_Code ON dbo.tb_Base_Serv5Attn(ServKindId,AttnType) WHERE IsDeleted=0;
        CREATE UNIQUE INDEX UX_Serv4ItemAttn_Rule ON dbo.tb_Base_Serv4ItemAttn(ServKindId,ServTypeId,ServItemId,ServAttnId,ServStatusId) WHERE IsDeleted=0;
        CREATE INDEX IX_OrderServiceAttn_Stage ON dbo.tb_Order_ServiceAttn(OrderId,IsDeleted,IsApplicable,ServStatusId) INCLUDE(ServItemAttnId,ServAttnId);';
        DECLARE @cols TABLE(tbl sysname,col sysname,caption nvarchar(90));
        INSERT @cols VALUES
            ('tb_Base_Serv4ItemAttn','ServTypeId',N'业务子类（0 通用）'),
            ('tb_Base_Serv4ItemAttn','ServAttnId',N'业务附件定义 ID'),
            ('tb_Base_Serv5Attn','IsActived',N'启用'),
            ('tb_Order_ServiceAttn','ServAttnId',N'业务附件定义 ID'),
            ('tb_Order_ServiceAttn','ServStatusId',N'建单时的上传状态 ID（空沿用原资料审核规则）'),
            ('tb_Order_ServiceAttn','IsApplicable',N'当前业务范围适用，0 为保留的历史文件');
        DECLARE @tbl sysname,@col sysname,@caption nvarchar(90);
        WHILE EXISTS (SELECT 1 FROM @cols)
        BEGIN
            SELECT TOP(1) @tbl=tbl,@col=col,@caption=caption FROM @cols;
            EXEC sys.sp_addextendedproperty 'MS_Description',@caption,'SCHEMA','dbo','TABLE',@tbl,'COLUMN',@col;
            DELETE @cols WHERE tbl=@tbl AND col=@col;
        END
    END;
    IF COL_LENGTH('dbo.tb_Order_ServiceAttn','IsApplicable') IS NULL OR COL_LENGTH('dbo.tb_Base_Serv4ItemAttn','AttnType') IS NOT NULL
        THROW 51655, 'Incomplete attachment migration', 1;
    COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
