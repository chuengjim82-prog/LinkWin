-- LinkWinBzss，先完成 Serv5StatusMigration.sql。同步发布新 Bzss，旧程序依赖被移除的视图。
-- 仅迁移空关联表，保留所有定义、流程、权限及角色授权 ID。多语言另执行 OrderServiceStatusUILanguage.sql。
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET LOCK_TIMEOUT 10000;
IF DB_NAME() <> 'LinkWinBzss' THROW 51400,'Expected LinkWinBzss',1;
BEGIN TRY
    BEGIN TRAN;
    DECLARE @app int=(SELECT Id FROM LinkWinBase.dbo.tb_Auth_AppsInfo WHERE AppsCode='BZSS' AND IsDeleted=0);
    DECLARE @view int=(SELECT Id FROM LinkWinBase.dbo.tb_Auth_CrudInfo WHERE AppsId=@app AND CrudCode='service-status.view' AND IsDeleted=0);
    DECLARE @new int=(SELECT Id FROM LinkWinBase.dbo.tb_Auth_AppsMenu WITH(UPDLOCK,HOLDLOCK)
        WHERE AppsId=@app AND MenuCode='bzss.serv5-statuses' AND RoutePath='/base/serv5-status' AND IsDeleted=0);
    IF @new IS NULL OR @view IS NULL OR EXISTS(SELECT 1 FROM LinkWinBase.dbo.tb_Auth_AppsMenu
        WHERE Id=@new AND ISNULL(CrudInfoId,0) NOT IN (0,@view))
        THROW 51401,'Review status menu permissions',1;

    IF COL_LENGTH('dbo.tb_Base_Serv5Status','ServItemId') IS NULL
    BEGIN
        IF OBJECT_ID('dbo.tb_Base_Serv4ItemStatus','U') IS NULL OR OBJECT_ID('dbo.vw_Base_Serv4ItemStatus','V') IS NULL
            THROW 51402,'Unexpected source schema',1;
        EXEC(N'IF EXISTS(SELECT 1 FROM dbo.tb_Base_Serv4ItemStatus WITH(TABLOCKX,HOLDLOCK))
            THROW 51403,''Existing links must be reviewed before migration'',1;');
        IF EXISTS(SELECT 1 FROM sys.sql_expression_dependencies
            WHERE referenced_id IN (OBJECT_ID('dbo.tb_Base_Serv4ItemStatus'),OBJECT_ID('dbo.vw_Base_Serv4ItemStatus'))
              AND referencing_id NOT IN (OBJECT_ID('dbo.vw_Base_Serv4ItemStatus'),OBJECT_ID('dbo.tb_Base_Serv4ItemStatus')))
            THROW 51404,'Unexpected dependency',1;
        ALTER TABLE dbo.tb_Base_Serv5Status ADD ServItemId int NOT NULL
            CONSTRAINT DF_tb_Base_Serv5Status_ServItemId DEFAULT(0) WITH VALUES;
        EXEC(N'ALTER TABLE dbo.tb_Base_Serv5Status ADD CONSTRAINT CK_tb_Base_Serv5Status_Service
            CHECK(ServItemId=0 OR (ServItemId>0 AND StatusLevel=2 AND ServKindId>0));
            CREATE INDEX IX_tb_Base_Serv5Status_ServItemId ON dbo.tb_Base_Serv5Status(ServItemId,IsDeleted);
            IF EXISTS(SELECT 1 FROM dbo.tb_Base_Serv5Status WHERE ServItemId<>0) THROW 51405,''Unexpected service'',1;');
        DROP VIEW dbo.vw_Base_Serv4ItemStatus;
        DROP TABLE dbo.tb_Base_Serv4ItemStatus;
    END;
    IF OBJECT_ID('dbo.tb_Base_Serv4ItemStatus') IS NOT NULL OR OBJECT_ID('dbo.vw_Base_Serv4ItemStatus') IS NOT NULL
        THROW 51406,'Partial status migration',1;
    EXEC(N'CREATE OR ALTER VIEW [dbo].[vw_Base_Serv5Status]
as
SELECT a.[Id]
      ,a.[ServKindId]
      ,a.[ServTypeId]
      ,a.[ServItemId]
      ,a.[ParentId]
      ,a.[NxStatusiY]
      ,a.[NxStatusiN]
      ,a.[CanCancel]
      ,a.[StatusLevel]
      ,a.[ObjectType]
      ,a.[Statusi]
      ,a.[Statuss]
      ,a.[NameLtId]
      ,d.[DefaultVal] as [Statust]
      ,a.[DisColor]
      ,a.[SortIndex]
      ,a.[IsVisibled]
      ,a.[IsFinished]
      ,a.[IsActived]
      ,a.[Remark]
      ,a.[IsDeleted]
      ,a.[CreatorId]
      ,a.[CreatorNic]
      ,a.[CreateTime]
      ,a.[UpdaterId]
      ,a.[UpdaterNic]
      ,a.[UpdateTime]
      ,a.[DeleterId]
      ,a.[DeleterNic]
      ,a.[DeleteTime]
      ,b.[Code] as ServKindCode
      ,b.[NameLtId] as ServKindNameLtId
      ,b.[SortIndex] as ServKindIndex
      ,c.[Code] as ServTypeCode
      ,c.[NameLtId] as ServTypeNameLtId
      ,c.[SortIndex] as ServTypeIndex
      ,i.[Code] as ServItemCode
      ,i.[NameLtId] as ServItemNameLtId
      ,i.[SortIndex] as ServItemIndex
      ,i.[IsActived] as ServItemActived
FROM [dbo].[tb_Base_Serv5Status] as a
left join [dbo].[tb_Base_Serv1Kind] as b
on a.[ServKindId] = b.[Id]
left join [dbo].[tb_Base_Serv2Type] as c
on a.[ServTypeId] = c.[Id]
left join [dbo].[tb_Base_Serv4Item] as i
on a.[ServItemId] = i.[Id]
left join [LinkWinBase].[dbo].[tb_Basc_LangText] as d
on a.[NameLtId] = d.[Id] and d.[IsDeleted] = 0;');
    EXEC(N'IF (SELECT COUNT_BIG(*) FROM dbo.vw_Base_Serv5Status)<>(SELECT COUNT_BIG(*) FROM dbo.tb_Base_Serv5Status)
        THROW 51407,''Status view mismatch'',1;');

    -- 保留 service-status.* 功能及其角色授权，转移原菜单绑定和五条维护接口。
    DECLARE @now datetime=SYSUTCDATETIME();
    DECLARE @routes TABLE(Code varchar(50),Verb varchar(10),Suffix varchar(10));
    INSERT @routes VALUES('service-status.view','GET',''),('service-status.view','GET','/{id}'),
        ('service-status.create','POST',''),('service-status.edit','PUT','/{id}'),('service-status.delete','DELETE','/{id}');
    IF EXISTS(SELECT 1 FROM LinkWinBase.dbo.tb_Auth_CrudItem i
        JOIN LinkWinBase.dbo.tb_Auth_CrudInfo c ON i.CrudInfoId=c.Id
        WHERE c.AppsId=@app AND i.IsDeleted=0 AND c.IsDeleted=0 AND i.ApiPath IN ('/api/base/serv5-status','/api/base/serv5-status/{id}')
        AND NOT EXISTS(SELECT 1 FROM @routes r WHERE r.Code=c.CrudCode AND r.Verb=i.Method AND i.ApiPath='/api/base/serv5-status'+r.Suffix))
        THROW 51408,'Conflicting status permissions',1;
    UPDATE i SET ApiPath='/api/base/serv5-status'+r.Suffix
    FROM LinkWinBase.dbo.tb_Auth_CrudItem i
    JOIN LinkWinBase.dbo.tb_Auth_CrudInfo c ON c.Id=i.CrudInfoId
    JOIN @routes r ON r.Code=c.CrudCode AND i.Method=r.Verb AND i.ApiPath='/api/base/serv4-item-status'+r.Suffix
    WHERE c.AppsId=@app AND c.IsDeleted=0 AND i.IsDeleted=0;
    IF EXISTS(SELECT 1 FROM @routes r WHERE 1<>(SELECT COUNT(*) FROM LinkWinBase.dbo.tb_Auth_CrudItem i
        JOIN LinkWinBase.dbo.tb_Auth_CrudInfo c ON c.Id=i.CrudInfoId
        WHERE c.AppsId=@app AND c.IsDeleted=0 AND i.IsDeleted=0 AND r.Code=c.CrudCode
            AND i.Method=r.Verb AND i.ApiPath='/api/base/serv5-status'+r.Suffix))
        THROW 51409,'Check service-status routes',1;
    UPDATE LinkWinBase.dbo.tb_Auth_CrudItem SET IsDeleted=1,DeleteTime=@now
        WHERE CrudInfoId=@view AND IsDeleted=0 AND ApiPath IN ('/api/base/serv4-item-status-view','/api/base/serv4-item-status-view/{id}');
    IF EXISTS(SELECT 1 FROM LinkWinBase.dbo.tb_Auth_AppsMenu
        WHERE AppsId=@app AND MenuCode='bzss.serv-statuses' AND IsDeleted=0 AND ISNULL(CrudInfoId,0)<>@view)
        THROW 51410,'Old menu has a different permission',1;
    UPDATE LinkWinBase.dbo.tb_Auth_AppsMenu SET IsDeleted=1,DeleteTime=@now,CrudInfoId=NULL
        WHERE AppsId=@app AND MenuCode='bzss.serv-statuses' AND IsDeleted=0;
    UPDATE LinkWinBase.dbo.tb_Auth_AppsMenu SET CrudInfoId=@view,AllowAny=0 WHERE Id=@new;
    UPDATE t SET DefaultVal=REPLACE(t.DefaultVal,N'产品服务状态',N'业务状态定义')
    FROM LinkWinBase.dbo.tb_Basc_LangText t JOIN LinkWinBase.dbo.tb_Auth_CrudInfo c ON t.Id=c.NameLtId
    WHERE c.AppsId=@app AND c.IsDeleted=0 AND c.CrudCode IN (SELECT Code FROM @routes) AND t.DefaultVal LIKE N'%产品服务状态%';
    UPDATE i SET LangTextVal=CASE l.LangCode
        WHEN 'en' THEN REPLACE(i.LangTextVal,N'Service statuses',N'Business status definitions')
        WHEN 'ar' THEN REPLACE(i.LangTextVal,N'حالات الخدمة',N'تعريفات حالات الأعمال')
        ELSE REPLACE(i.LangTextVal,N'产品服务状态',N'业务状态定义') END
    FROM LinkWinBase.dbo.tb_Basc_LangTextItem i JOIN LinkWinBase.dbo.tb_Auth_CrudInfo c ON i.LangTextId=c.NameLtId
    JOIN LinkWinBase.dbo.tb_Basc_Language l ON l.Id=i.LanguageId
    WHERE c.AppsId=@app AND c.IsDeleted=0 AND i.IsDeleted=0 AND c.CrudCode IN (SELECT Code FROM @routes)
      AND l.LangCode IN ('zh','en','ar');
    COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
