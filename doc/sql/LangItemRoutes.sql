-- 在译文表迁移完成后，与新版 Base、Bzss、管理端同步切换。保留菜单、权限和资源 ID。
SET XACT_ABORT ON;
SET LOCK_TIMEOUT 10000;
IF DB_NAME()<>'LinkWinBase' THROW 51350,N'请连接 LinkWinBase',1;
BEGIN TRY
    BEGIN TRANSACTION;
    DECLARE @app int=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BASE' AND IsDeleted=0);
    DECLARE @menu int=(SELECT Id FROM dbo.tb_Auth_AppsMenu WITH(UPDLOCK,HOLDLOCK)
        WHERE AppsId=@app AND MenuCode='i18n.texts' AND IsDeleted=0 AND RoutePath IN ('/basc/lang-text','/basc/lang-item'));
    DECLARE @area int=(SELECT Id FROM dbo.tb_Basc_LangArea WITH(UPDLOCK,HOLDLOCK)
        WHERE AppsId=0 AND AreaType=1 AND IsDeleted=0 AND AreaCode IN ('Page.LangText','Page.LangItem'));
    IF @menu IS NULL OR @area IS NULL OR COL_LENGTH('dbo.tb_Basc_LangText','LangItemId') IS NULL
        THROW 51351,N'请核对语言维护菜单、资源模块和译文表',1;
    IF EXISTS(SELECT 1 FROM dbo.tb_Auth_AppsMenu WHERE AppsId=@app AND IsDeleted=0 AND Id<>@menu AND RoutePath='/basc/lang-item')
        THROW 51352,N'语言维护地址已被其他菜单占用',1;

    DECLARE @paths TABLE(Id int PRIMARY KEY,Verb varchar(10) UNIQUE,NewPath varchar(100));
    INSERT @paths
    SELECT i.Id,i.Method,REPLACE(i.ApiPath,'/lang-text','/lang-item')
    FROM dbo.tb_Auth_CrudItem i WITH(UPDLOCK,HOLDLOCK)
    JOIN dbo.tb_Auth_CrudInfo f ON f.Id=i.CrudInfoId AND f.AppsId=@app AND f.IsDeleted=0
    JOIN (VALUES ('GET','view',''),('POST','create',''),('PUT','edit','/{id}'),('DELETE','delete','/{id}')) v(Verb,Op,Suffix)
        ON i.Method=v.Verb AND f.CrudCode='i18n.texts.'+v.Op
    WHERE i.IsDeleted=0 AND i.ApiPath IN ('/api/basc/lang-text'+v.Suffix,'/api/basc/lang-item'+v.Suffix);
    IF (SELECT COUNT(*) FROM @paths)<>4 OR EXISTS(
        SELECT 1 FROM dbo.tb_Auth_CrudItem i JOIN dbo.tb_Auth_CrudInfo f ON f.Id=i.CrudInfoId
        JOIN @paths p ON i.ApiPath=p.NewPath AND i.Method=p.Verb AND i.Id<>p.Id
        WHERE f.AppsId=@app AND i.IsDeleted=0 AND f.IsDeleted=0)
        THROW 51353,N'语言维护权限缺失或存在路径冲突',1;
    UPDATE dbo.tb_Auth_AppsMenu SET RoutePath='/basc/lang-item' WHERE Id=@menu AND RoutePath='/basc/lang-text';
    DECLARE @menus int=@@ROWCOUNT;
    UPDATE i SET ApiPath=p.NewPath FROM dbo.tb_Auth_CrudItem i JOIN @paths p ON i.Id=p.Id WHERE i.ApiPath<>p.NewPath;
    DECLARE @rights int=@@ROWCOUNT;
    UPDATE dbo.tb_Basc_LangArea SET AreaCode='Page.LangItem' WHERE Id=@area AND AreaCode='Page.LangText';
    SELECT @menus AS Menus,@rights AS Paths,@@ROWCOUNT AS Areas;
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
