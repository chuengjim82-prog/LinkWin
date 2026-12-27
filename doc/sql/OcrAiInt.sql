-- LinkWinDocs. Set @wide=1 to restore the original bigint types.
SET XACT_ABORT ON;
SET NOCOUNT ON;
IF DB_NAME() <> 'LinkWinDocs' THROW 51501,'Expected LinkWinDocs',1;
DECLARE @wide bit=0;
BEGIN TRY
BEGIN TRAN;
DECLARE @r int=OBJECT_ID('dbo.tb_OcrAi_Recognition'),@u int=OBJECT_ID('dbo.tb_OcrAi_AiUsage');
IF @r IS NULL OR @u IS NULL THROW 51502,'Missing Docs tables',1;
IF EXISTS(SELECT 1 FROM sys.columns WHERE object_id=@r AND name='Id' AND system_type_id=IIF(@wide=1,56,127))
BEGIN
 DECLARE @rc int,@uc int;
 SELECT @rc=COUNT(*) FROM dbo.tb_OcrAi_Recognition WITH(TABLOCKX,HOLDLOCK);
 SELECT @uc=COUNT(*) FROM dbo.tb_OcrAi_AiUsage WITH(TABLOCKX,HOLDLOCK);
 IF EXISTS(SELECT 1 FROM dbo.tb_OcrAi_Recognition WHERE Statusi<2 AND InvalidatedAt IS NULL) THROW 51503,'Pending jobs',1;
 IF @wide=0 AND (IDENT_CURRENT('dbo.tb_OcrAi_Recognition')>=2147483647 OR IDENT_CURRENT('dbo.tb_OcrAi_AiUsage')>=2147483647 OR
 EXISTS(SELECT 1 FROM dbo.tb_OcrAi_Recognition CROSS APPLY (VALUES(Id),(BusinessId),(AttachmentId),(FormFileId),(AppliedBy),(CreatorId),(UpdaterId)) v(n) WHERE n NOT BETWEEN -2147483648 AND 2147483647) OR
 EXISTS(SELECT 1 FROM dbo.tb_OcrAi_AiUsage CROSS APPLY (VALUES(Id),(RecognitionId),(TotalTokens)) v(n) WHERE n NOT BETWEEN -2147483648 AND 2147483647))
 THROW 51504,'Out of int range',1;
 DECLARE @fk sysname=(SELECT name FROM sys.foreign_keys WHERE parent_object_id=@u AND referenced_object_id=@r),
 @uk sysname=(SELECT name FROM sys.key_constraints WHERE parent_object_id=@u AND type='UQ'),
 @pk sysname=(SELECT name FROM sys.key_constraints WHERE parent_object_id=@u AND type='PK'),
 @ty varchar(6)=IIF(@wide=1,'bigint','int');
 DECLARE @sql nvarchar(max)=N'ALTER TABLE dbo.tb_OcrAi_AiUsage DROP CONSTRAINT '+QUOTENAME(@fk)+','+QUOTENAME(@uk)+','+QUOTENAME(@pk);
 IF @sql IS NULL THROW 51505,'Unexpected constraints',1;
 EXEC(@sql);
 DROP INDEX IX_OcrAi_AiUsage_AppTime ON dbo.tb_OcrAi_AiUsage;
 ALTER TABLE dbo.tb_OcrAi_AiUsage DROP COLUMN TotalTokens,TotalAmount;
 DROP INDEX UX_OcrAi_Recognition_Active ON dbo.tb_OcrAi_Recognition;
 DROP INDEX IX_OcrAi_Recognition_History ON dbo.tb_OcrAi_Recognition;
 DROP INDEX IX_OcrAi_Recognition_Queue ON dbo.tb_OcrAi_Recognition;
 DROP INDEX IX_OcrAi_Recognition_Lease ON dbo.tb_OcrAi_Recognition;
 ALTER TABLE dbo.tb_OcrAi_Recognition DROP CONSTRAINT PK_OcrAi_Recognition,CK_OcrAi_Recognition_Source,CK_OcrAi_Recognition_Applied;
 EXEC('ALTER TABLE dbo.tb_OcrAi_Recognition ALTER COLUMN Id '+@ty+' NOT NULL;
 ALTER TABLE dbo.tb_OcrAi_Recognition ALTER COLUMN BusinessId '+@ty+' NOT NULL;
 ALTER TABLE dbo.tb_OcrAi_Recognition ALTER COLUMN AttachmentId '+@ty+' NOT NULL;
 ALTER TABLE dbo.tb_OcrAi_Recognition ALTER COLUMN FormFileId '+@ty+' NOT NULL;
 ALTER TABLE dbo.tb_OcrAi_Recognition ALTER COLUMN AppliedBy '+@ty+' NULL;
 ALTER TABLE dbo.tb_OcrAi_Recognition ALTER COLUMN CreatorId '+@ty+' NOT NULL;
 ALTER TABLE dbo.tb_OcrAi_Recognition ALTER COLUMN UpdaterId '+@ty+' NULL;
 ALTER TABLE dbo.tb_OcrAi_AiUsage ALTER COLUMN Id '+@ty+' NOT NULL;
 ALTER TABLE dbo.tb_OcrAi_AiUsage ALTER COLUMN RecognitionId '+@ty+' NOT NULL;
 ALTER TABLE dbo.tb_OcrAi_AiUsage ADD TotalTokens AS (CONVERT('+@ty+',InputTokens)+OutputTokens) PERSISTED, TotalAmount AS (InputAmount+OutputAmount) PERSISTED;');
 ALTER TABLE dbo.tb_OcrAi_Recognition ADD CONSTRAINT PK_OcrAi_Recognition PRIMARY KEY(Id),
 CONSTRAINT CK_OcrAi_Recognition_Source CHECK(AppId>0 AND BusinessId>0 AND AttachmentId>0 AND FormFileId>0 AND LEN(SourceType)>0 AND LEN(AttnType)>0 AND LEN(SchemaVersion)>0),
 CONSTRAINT CK_OcrAi_Recognition_Applied CHECK((Statusi=4 AND AppliedAt IS NOT NULL AND AppliedBy IS NOT NULL AND AppliedJson IS NOT NULL AND ISJSON(AppliedJson)=1) OR (Statusi<>4 AND AppliedAt IS NULL AND AppliedBy IS NULL AND AppliedJson IS NULL));
 CREATE UNIQUE INDEX UX_OcrAi_Recognition_Active ON dbo.tb_OcrAi_Recognition(AppId,SourceType,BusinessId,AttachmentId) WHERE InvalidatedAt IS NULL AND Statusi<2;
 CREATE INDEX IX_OcrAi_Recognition_History ON dbo.tb_OcrAi_Recognition(AppId,SourceType,BusinessId,AttachmentId,Id DESC) INCLUDE(FormFileId,AttnType,Statusi,InvalidatedAt,CreateTime);
 CREATE INDEX IX_OcrAi_Recognition_Queue ON dbo.tb_OcrAi_Recognition(NextRunAt,Id) WHERE InvalidatedAt IS NULL AND Statusi=0;
 CREATE INDEX IX_OcrAi_Recognition_Lease ON dbo.tb_OcrAi_Recognition(LeaseUntil,Id) WHERE InvalidatedAt IS NULL AND Statusi=1;
 SET @sql=N'ALTER TABLE dbo.tb_OcrAi_AiUsage ADD CONSTRAINT '+QUOTENAME(@pk)+' PRIMARY KEY(Id), CONSTRAINT '+QUOTENAME(@uk)+' UNIQUE(RecognitionId,AttemptNo),CONSTRAINT '+QUOTENAME(@fk)+' FOREIGN KEY(RecognitionId) REFERENCES dbo.tb_OcrAi_Recognition(Id);
 CREATE INDEX IX_OcrAi_AiUsage_AppTime ON dbo.tb_OcrAi_AiUsage(AppId,CreateTime,ModelId) INCLUDE(AttnType,Currency,TotalAmount,IsSuccess,TotalTokens);';
 EXEC(@sql);
 IF @rc<>(SELECT COUNT(*) FROM dbo.tb_OcrAi_Recognition) OR @uc<>(SELECT COUNT(*) FROM dbo.tb_OcrAi_AiUsage) THROW 51506,'Count mismatch',1;
END;
IF @wide=0 AND EXISTS(SELECT 1 FROM sys.tables t JOIN sys.columns c ON c.object_id=t.object_id WHERE c.system_type_id=127) THROW 51507,'Unexpected bigint',1;
COMMIT;
END TRY BEGIN CATCH
 IF @@TRANCOUNT>0 ROLLBACK;
 THROW;
END CATCH;
