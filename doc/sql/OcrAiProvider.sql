-- 使用 LinkWin.Api.Docs --migrate-ai-provider 调用，密文由运行服务的同一账号生成。
SET XACT_ABORT ON;
SET NOCOUNT ON;
IF DB_NAME()<>N'LinkWinDocs' THROW 51721,'Expected LinkWinDocs',1;
BEGIN TRY
BEGIN TRAN;
DECLARE @lock int,@now datetime=SYSUTCDATETIME();
EXEC @lock=sys.sp_getapplock @Resource='LinkWin.AiProviderMigration',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
IF @lock<0 THROW 51722,'Busy',1;
IF OBJECT_ID('dbo.tb_OcrAi_AiProvider') IS NULL
BEGIN
    IF EXISTS(SELECT 1 FROM dbo.tb_OcrAi_Recognition WITH(TABLOCKX,HOLDLOCK) WHERE Statusi<2 AND InvalidatedAt IS NULL)
        THROW 51723,'Waiting for active jobs',1;
    INSERT LinkWinBase.dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT 0,0,3,v.Code,v.Title,100,0,0,'Docs',@now FROM (VALUES
        ('OcrAi.AiProvider',N'AI 服务商'),('OcrAi.AiModel',N'AI 模型')) v(Code,Title)
    WHERE NOT EXISTS(SELECT 1 FROM LinkWinBase.dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaType=3 AND AreaCode=v.Code AND IsDeleted=0);
    CREATE TABLE dbo.tb_OcrAi_AiProvider(
        Id int IDENTITY PRIMARY KEY, Code varchar(64) NOT NULL UNIQUE,NameLtId int NOT NULL UNIQUE,
        Protocol varchar(50) NOT NULL,BaseUrl varchar(500) NOT NULL,ApiKeyEncrypted varbinary(max) NOT NULL,
        TimeoutSeconds int NOT NULL DEFAULT 120 CHECK(TimeoutSeconds BETWEEN 5 AND 600),
        IsEnabled bit NOT NULL DEFAULT 0,Remark nvarchar(500) NULL,
        CreatorId int NOT NULL,CreatorNic nvarchar(100) NOT NULL,CreateTime datetime2 NOT NULL DEFAULT SYSUTCDATETIME(),
        UpdaterId int NULL,UpdaterNic nvarchar(100) NULL,UpdateTime datetime2 NULL,RowVer rowversion NOT NULL
    );
    DECLARE @area int=(SELECT Id FROM LinkWinBase.dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaCode='OcrAi.AiProvider' AND AreaType=3 AND IsDeleted=0);
    INSERT LinkWinBase.dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    VALUES(@area,'Provider.Bailian','Bailian',N'阿里云百炼',0,0,0,'Docs',@now);
    DECLARE @nameId int=SCOPE_IDENTITY();
    INSERT LinkWinBase.dbo.tb_Basc_LangTextItem(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT @nameId,Id,IIF(LangCode='en',N'Alibaba Cloud Model Studio',N'علي بابا كلاود'),0,0,'Docs',@now
    FROM LinkWinBase.dbo.tb_Basc_Language WHERE IsDeleted=0 AND LangCode IN ('en','ar');
    INSERT dbo.tb_OcrAi_AiProvider(Code,NameLtId,Protocol,BaseUrl,ApiKeyEncrypted,TimeoutSeconds,IsEnabled,CreatorId,CreatorNic)
    VALUES('Bailian',@nameId,'OpenAICompatible',@url,@cipher,120,1,0,'Docs');
    ALTER TABLE dbo.tb_OcrAi_AiModel ADD ProviderId int NULL,NameLtId int NULL,
        Temperature decimal(4,2) NOT NULL DEFAULT 0 CHECK(Temperature BETWEEN 0 AND 2),
        MaxTokens int NOT NULL DEFAULT 8192 CHECK(MaxTokens BETWEEN 1 AND 1048576),
        DisableThinking bit NOT NULL DEFAULT 1,ExtraParams nvarchar(max) NULL CHECK(ISJSON(ExtraParams)=1);
    EXEC(N'
        DECLARE @area int=(SELECT Id FROM LinkWinBase.dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaCode=''OcrAi.AiModel'' AND AreaType=3 AND IsDeleted=0);
        INSERT LinkWinBase.dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
        SELECT @area,CONCAT(''Model.'',Id),Code,ModelName,0,0,0,''Docs'',SYSUTCDATETIME() FROM dbo.tb_OcrAi_AiModel;
        UPDATE m SET ProviderId=p.Id,NameLtId=t.Id FROM dbo.tb_OcrAi_AiModel m
        JOIN dbo.tb_OcrAi_AiProvider p ON p.Code=m.Provider
        JOIN LinkWinBase.dbo.tb_Basc_LangText t ON t.AreaId=@area AND t.TextCode=CONCAT(''Model.'',m.Id) AND t.IsDeleted=0;
        ALTER TABLE dbo.tb_OcrAi_AiModel ALTER COLUMN ProviderId int NOT NULL;
        ALTER TABLE dbo.tb_OcrAi_AiModel ALTER COLUMN NameLtId int NOT NULL;
        ALTER TABLE dbo.tb_OcrAi_AiModel ADD FOREIGN KEY(ProviderId) REFERENCES dbo.tb_OcrAi_AiProvider(Id), UNIQUE(ProviderId,ModelName), UNIQUE(NameLtId);');
    DECLARE @uq sysname=(SELECT i.name FROM sys.indexes i JOIN sys.index_columns c ON i.index_id=c.index_id AND i.object_id=c.object_id
        WHERE i.object_id=OBJECT_ID('dbo.tb_OcrAi_AiModel') AND i.is_unique_constraint=1 AND COL_NAME(c.object_id,c.column_id)='Provider');
    IF @uq IS NULL THROW 51724,'Check old model index',1;
    DECLARE @ddl nvarchar(500)='ALTER TABLE dbo.tb_OcrAi_AiModel DROP CONSTRAINT '+QUOTENAME(@uq);
    EXEC(@ddl);
    EXEC('ALTER TABLE dbo.tb_OcrAi_AiModel DROP COLUMN Provider');
END;
EXEC(N'CREATE OR ALTER VIEW dbo.vw_OcrAi_AiModel AS
    SELECT m.*,p.Code Provider,p.IsEnabled ProviderEnabled,t.DefaultVal Zh,n.En,n.Ar
    FROM dbo.tb_OcrAi_AiModel m JOIN dbo.tb_OcrAi_AiProvider p ON p.Id=m.ProviderId
    JOIN LinkWinBase.dbo.tb_Basc_LangText t ON t.Id=m.NameLtId
    OUTER APPLY (SELECT MAX(IIF(l.LangCode=''en'',i.LangTextVal,NULL)) En,MAX(IIF(l.LangCode=''ar'',i.LangTextVal,NULL)) Ar
       FROM LinkWinBase.dbo.tb_Basc_LangTextItem i JOIN LinkWinBase.dbo.tb_Basc_Language l ON l.Id=i.LanguageId
       WHERE i.LangTextId=t.Id AND i.IsDeleted=0 AND l.IsDeleted=0)n');
COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
