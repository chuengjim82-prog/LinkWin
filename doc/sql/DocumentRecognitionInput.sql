SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinDocs' THROW 51000, 'Expected LinkWinDocs', 1;
IF COL_LENGTH('dbo.tb_OcrAi_Recognition','InputPayload') IS NULL
    ALTER TABLE dbo.tb_OcrAi_Recognition ADD InputPayload varbinary(max) NULL;
SELECT COL_LENGTH('dbo.tb_OcrAi_Recognition','InputPayload') AS PayloadLength;
