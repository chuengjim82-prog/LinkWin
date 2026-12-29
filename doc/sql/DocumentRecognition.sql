-- LinkWinDocs / SQL Server 2016+。仅新增识别任务，不修改已有业务表。时间统一为 UTC。
-- 一行对应一次逻辑识别。自动重试沿用原行，手工重新识别使用新的 RequestId 和新行。
-- SourceType='Order' 时 BusinessId / AttachmentId 分别为订单 Id / tb_Order_ServiceAttn.Id。
-- 入队及采用前校验附件归属、上传状态、AttnType 和 FormFileId。替换或删除时设置 InvalidatedAt。
-- 所有写回使用 RowVer 乐观并发控制。任务超时重新领取后，旧执行者不得提交结果。
SET XACT_ABORT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET ANSI_PADDING ON;
SET ANSI_WARNINGS ON;
SET ARITHABORT ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET NUMERIC_ROUNDABORT OFF;
IF DB_NAME() <> N'LinkWinDocs' THROW 51000, 'Expected LinkWinDocs', 1;
IF OBJECT_ID(N'dbo.tb_OcrAi_Recognition') IS NOT NULL THROW 51001, 'Recognition table already exists', 1;

BEGIN TRY
    BEGIN TRANSACTION;
    CREATE TABLE dbo.tb_OcrAi_Recognition (
        Id int IDENTITY(1,1) NOT NULL CONSTRAINT PK_OcrAi_Recognition PRIMARY KEY,
        AppId int NOT NULL,                    -- 来自已验证的 JWT app_id，禁止由请求体指定
        RequestId uniqueidentifier NOT NULL,
        CONSTRAINT UQ_OcrAi_Recognition_Request UNIQUE (AppId, RequestId),
        SourceType varchar(50) NOT NULL,
        BusinessId int NOT NULL,
        AttachmentId int NOT NULL,
        FormFileId int NOT NULL,
        AttnType varchar(50) NOT NULL,          -- 附件类型快照，如 BL
        InputPayload varbinary(max) NULL,      -- 加密任务输入，完成、失败或失效时清除
        QueueHost nvarchar(128) NULL CONSTRAINT DF_OcrAi_Recognition_QueueHost DEFAULT (HOST_NAME()),
        FileHash binary(32) NULL,              -- 原文件 SHA-256，不跨业务单据自动复用
        SchemaVersion varchar(32) NOT NULL,    -- 对应单据的输出结构版本
        Provider varchar(64) NULL,
        ModelName varchar(128) NULL,
        PromptVersion varchar(32) NULL,

        -- 0 排队，1 执行中，2 成功待采用，3 失败，4 已随业务单据保存
        Statusi tinyint NOT NULL DEFAULT (0),
        AttemptCount int NOT NULL DEFAULT (0),
        NextRunAt datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
        StartedAt datetime2(3) NULL,
        LeaseUntil datetime2(3) NULL,           -- 执行者租约，超时可重新领取
        FinishedAt datetime2(3) NULL,
        ErrorCode varchar(64) NULL,
        ErrorMessage nvarchar(1000) NULL,      -- 脱敏后的错误摘要
        ResultJson nvarchar(max) NULL,         -- 标准化识别快照，含明细、来源页码和原文
        ValidationJson nvarchar(max) NULL,     -- 匹配候选、冲突、校验提示
        AppliedJson nvarchar(max) NULL,        -- 实际保存的字段和明细，含人工修改
        AppliedBy int NULL,
        AppliedAt datetime2(3) NULL,
        InvalidatedAt datetime2(3) NULL,        -- 独立于状态，保留历史采用记录
        CreatorId int NOT NULL,
        CreatorNic varchar(50) NULL,
        CreateTime datetime2(3) NOT NULL DEFAULT SYSUTCDATETIME(),
        UpdaterId int NULL,
        UpdaterNic varchar(50) NULL,
        UpdateTime datetime2(3) NULL,
        RowVer rowversion NOT NULL,

        CONSTRAINT CK_OcrAi_Recognition_Source CHECK
            (AppId > 0 AND BusinessId > 0 AND AttachmentId > 0 AND FormFileId > 0
             AND LEN(SourceType) > 0 AND LEN(AttnType) > 0 AND LEN(SchemaVersion) > 0),
        CONSTRAINT CK_OcrAi_Recognition_Status CHECK
            (Statusi BETWEEN 0 AND 4 AND AttemptCount >= 0
             AND ((Statusi = 1 AND LeaseUntil IS NOT NULL AND StartedAt IS NOT NULL)
               OR (Statusi <> 1 AND LeaseUntil IS NULL))
             AND ((Statusi IN (0,1) AND FinishedAt IS NULL)
               OR (Statusi IN (2,3,4) AND FinishedAt IS NOT NULL))),
        CONSTRAINT CK_OcrAi_Recognition_Result CHECK
            ((Statusi NOT IN (2,4) OR ResultJson IS NOT NULL)
             AND (ResultJson IS NULL OR ISJSON(ResultJson) = 1)
             AND (ValidationJson IS NULL OR ISJSON(ValidationJson) = 1)),
        CONSTRAINT CK_OcrAi_Recognition_Applied CHECK
            ((Statusi = 4 AND AppliedAt IS NOT NULL AND AppliedBy IS NOT NULL
              AND AppliedJson IS NOT NULL AND ISJSON(AppliedJson) = 1)
             OR (Statusi <> 4 AND AppliedAt IS NULL AND AppliedBy IS NULL AND AppliedJson IS NULL))
    );

    -- 每个应用的同一附件最多一个有效在途任务。重新识别时保留历史结果。
    CREATE UNIQUE INDEX UX_OcrAi_Recognition_Active
        ON dbo.tb_OcrAi_Recognition (AppId, SourceType, BusinessId, AttachmentId)
        WHERE InvalidatedAt IS NULL AND Statusi < 2;
    CREATE INDEX IX_OcrAi_Recognition_History
        ON dbo.tb_OcrAi_Recognition (AppId, SourceType, BusinessId, AttachmentId, Id DESC)
        INCLUDE (FormFileId, AttnType, Statusi, InvalidatedAt, CreateTime);
    CREATE INDEX IX_OcrAi_Recognition_Queue
        ON dbo.tb_OcrAi_Recognition (NextRunAt, Id)
        WHERE InvalidatedAt IS NULL AND Statusi = 0;
    CREATE INDEX IX_OcrAi_Recognition_Lease
        ON dbo.tb_OcrAi_Recognition (LeaseUntil, Id)
        WHERE InvalidatedAt IS NULL AND Statusi = 1;
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
