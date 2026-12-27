-- LinkWinDocs：已有环境直接执行。新环境先执行 DocumentRecognition.sql。切换时停用旧 Docs。
SET XACT_ABORT ON;
SET NOCOUNT ON;
SET LOCK_TIMEOUT 10000;
IF DB_NAME() <> N'LinkWinDocs' THROW 51000, 'Expected LinkWinDocs', 1;
BEGIN TRY
    BEGIN TRANSACTION;
    IF OBJECT_ID(N'dbo.tb_Doc_Recognition', N'U') IS NOT NULL
    BEGIN
        IF OBJECT_ID(N'dbo.tb_OcrAi_Recognition') IS NOT NULL THROW 51001, 'Both recognition tables exist', 1;
        IF EXISTS(SELECT 1 FROM dbo.tb_Doc_Recognition WITH(TABLOCKX,HOLDLOCK) WHERE Statusi=1 AND InvalidatedAt IS NULL)
            THROW 51002, 'Recognition worker is busy', 1;
        EXEC sys.sp_rename N'dbo.tb_Doc_Recognition', N'tb_OcrAi_Recognition', 'OBJECT';
        EXEC sys.sp_rename N'dbo.PK_Doc_Recognition', N'PK_OcrAi_Recognition', 'OBJECT';
        EXEC sys.sp_rename N'dbo.UQ_Doc_Recognition_Request', N'UQ_OcrAi_Recognition_Request', 'OBJECT';
        EXEC sys.sp_rename N'dbo.CK_Doc_Recognition_Source', N'CK_OcrAi_Recognition_Source', 'OBJECT';
        EXEC sys.sp_rename N'dbo.CK_Doc_Recognition_Status', N'CK_OcrAi_Recognition_Status', 'OBJECT';
        EXEC sys.sp_rename N'dbo.CK_Doc_Recognition_Result', N'CK_OcrAi_Recognition_Result', 'OBJECT';
        EXEC sys.sp_rename N'dbo.CK_Doc_Recognition_Applied', N'CK_OcrAi_Recognition_Applied', 'OBJECT';
        EXEC sys.sp_rename N'dbo.tb_OcrAi_Recognition.UX_Doc_Recognition_Active', N'UX_OcrAi_Recognition_Active', 'INDEX';
        EXEC sys.sp_rename N'dbo.tb_OcrAi_Recognition.IX_Doc_Recognition_History', N'IX_OcrAi_Recognition_History', 'INDEX';
        EXEC sys.sp_rename N'dbo.tb_OcrAi_Recognition.IX_Doc_Recognition_Queue', N'IX_OcrAi_Recognition_Queue', 'INDEX';
        EXEC sys.sp_rename N'dbo.tb_OcrAi_Recognition.IX_Doc_Recognition_Lease', N'IX_OcrAi_Recognition_Lease', 'INDEX';
        DECLARE @old nvarchar(300), @new sysname;
        WHILE 1=1
        BEGIN
            SELECT TOP (1) @old=N'dbo.'+QUOTENAME(d.name), @new=N'DF_OcrAi_Recognition_'+c.name
            FROM sys.default_constraints d JOIN sys.columns c
              ON c.object_id=d.parent_object_id AND c.column_id=d.parent_column_id
            WHERE d.parent_object_id=OBJECT_ID('dbo.tb_OcrAi_Recognition') AND d.is_system_named=1
              AND d.name LIKE 'DF__tb_Doc%';
            IF @@ROWCOUNT=0 BREAK;
            EXEC sys.sp_rename @old, @new, 'OBJECT';
        END
    END
    IF OBJECT_ID(N'dbo.tb_OcrAi_Recognition',N'U') IS NULL THROW 51003, 'Missing recognition table', 1;
    IF COL_LENGTH('dbo.tb_OcrAi_Recognition','InputPayload') IS NULL
        ALTER TABLE dbo.tb_OcrAi_Recognition ADD InputPayload varbinary(max) NULL;

    IF OBJECT_ID('dbo.tb_OcrAi_AiModel','U') IS NULL
    CREATE TABLE dbo.tb_OcrAi_AiModel (
        Id int IDENTITY PRIMARY KEY,
        Code varchar(64) NOT NULL UNIQUE,
        Provider varchar(64) NOT NULL,
        ModelName varchar(128) NOT NULL,
        Currency char(3) NOT NULL,
        IsEnabled bit NOT NULL DEFAULT 1,
        CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
        UpdateTime datetime2(3) NULL,
        RowVer rowversion NOT NULL,
        UNIQUE(Provider,ModelName)
    );

    -- 每次请求按输入量选择能覆盖它的最小上限，整次调用套用这一档。
    IF OBJECT_ID('dbo.tb_OcrAi_AiModelPrice','U') IS NULL
    CREATE TABLE dbo.tb_OcrAi_AiModelPrice (
        Id int IDENTITY PRIMARY KEY,
        ModelId int NOT NULL REFERENCES dbo.tb_OcrAi_AiModel(Id),
        MaxInputTokens int NOT NULL CHECK(MaxInputTokens>0),
        InputPrice decimal(18,8) NOT NULL CHECK(InputPrice>=0),
        OutputPrice decimal(18,8) NOT NULL CHECK(OutputPrice>=0),
        UNIQUE(ModelId,MaxInputTokens)
    );

    IF COL_LENGTH('dbo.tb_OcrAi_AiModelPrice','RowVer') IS NULL
        ALTER TABLE dbo.tb_OcrAi_AiModelPrice ADD RowVer rowversion NOT NULL;

    IF OBJECT_ID('dbo.tb_OcrAi_AiUsage','U') IS NULL
    BEGIN
        CREATE TABLE dbo.tb_OcrAi_AiUsage (
            Id int IDENTITY PRIMARY KEY,
            AppId int NOT NULL,
            RecognitionId int NOT NULL REFERENCES dbo.tb_OcrAi_Recognition(Id),
            AttemptNo int NOT NULL CHECK(AttemptNo>0),
            AttnType varchar(50) NOT NULL,
            ModelId int NOT NULL REFERENCES dbo.tb_OcrAi_AiModel(Id),
            Provider varchar(64) NOT NULL,
            ModelName varchar(128) NOT NULL,
            Currency char(3) NOT NULL,
            InputTokens int NULL CHECK(InputTokens>=0),
            OutputTokens int NULL CHECK(OutputTokens>=0),
            TotalTokens AS (CONVERT(int,InputTokens)+OutputTokens) PERSISTED,
            InputPrice decimal(18,8) NULL,
            OutputPrice decimal(18,8) NULL,
            InputAmount decimal(18,8) NULL,
            OutputAmount decimal(18,8) NULL,
            TotalAmount AS (InputAmount+OutputAmount) PERSISTED,
            DurationMs int NULL,
            IsSuccess bit NULL, -- NULL 表示调用未完成或结果未知
            ErrorCode varchar(64) NULL,
            CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
            FinishedAt datetime2(3) NULL,
            UNIQUE(RecognitionId,AttemptNo)
        );
        CREATE INDEX IX_OcrAi_AiUsage_AppTime ON dbo.tb_OcrAi_AiUsage(AppId,CreateTime,ModelId)
            INCLUDE(AttnType,Currency,TotalAmount,IsSuccess,TotalTokens);
    END
    IF NOT EXISTS(SELECT 1 FROM dbo.tb_OcrAi_AiModel WHERE Code='BillVision')
    BEGIN
        IF COL_LENGTH('dbo.tb_OcrAi_AiModel','ProviderId') IS NOT NULL THROW 51725,'Configure BillVision in AI models',1;
        EXEC(N'INSERT dbo.tb_OcrAi_AiModel(Code,Provider,ModelName,Currency)
            VALUES(''BillVision'',''Bailian'',''qwen3-vl-plus'',''CNY'')');
        DECLARE @id int=(SELECT Id FROM dbo.tb_OcrAi_AiModel WHERE Code='BillVision');
        INSERT dbo.tb_OcrAi_AiModelPrice(ModelId,MaxInputTokens,InputPrice,OutputPrice)
        VALUES(@id,32768,1,10),(@id,131072,1.5,15),(@id,262144,3,30);
    END
    COMMIT;
END TRY
BEGIN CATCH
    IF XACT_STATE()<>0 ROLLBACK;
    THROW;
END CATCH;
