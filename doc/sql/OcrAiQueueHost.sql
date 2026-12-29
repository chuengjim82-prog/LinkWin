-- 先暂停所有 Docs 的识别任务，再执行此脚本并更新所有消费者。历史记录保持 NULL。
SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinDocs' THROW 51000, 'Expected LinkWinDocs', 1;
BEGIN TRANSACTION;
IF COL_LENGTH('dbo.tb_OcrAi_Recognition','QueueHost') IS NULL
BEGIN
    IF EXISTS (SELECT 1 FROM dbo.tb_OcrAi_Recognition WITH (TABLOCKX,HOLDLOCK)
               WHERE Statusi IN (0,1) AND InvalidatedAt IS NULL)
        THROW 51001, 'Wait for active recognition jobs to finish', 1;
    ALTER TABLE dbo.tb_OcrAi_Recognition ADD QueueHost nvarchar(128) NULL
        CONSTRAINT DF_OcrAi_Recognition_QueueHost DEFAULT (HOST_NAME());
END;
COMMIT TRANSACTION;
