IF DB_NAME() <> N'LinkWinBase' THROW 51000,'Expected LinkWinBase',1;
SET XACT_ABORT ON;
SET NOCOUNT ON;
BEGIN TRAN;
DECLARE @base bigint=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BASE' AND IsDeleted=0);
DECLARE @bzss bigint=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BZSS' AND IsDeleted=0);
IF @base IS NULL OR @bzss IS NULL THROW 51001,'Missing BASE or BZSS app',1;

-- 只移动从 1 开始连续占用的一级菜单，遇到空位即停止。重复执行不改变排序。
DECLARE @app bigint, @code varchar(32), @gap int;
SET @app=@base;
WHILE @app IS NOT NULL
BEGIN
    SET @code=CASE WHEN @app=@base THEN 'home' ELSE 'bzss.home' END;
    IF NOT EXISTS (SELECT 1 FROM dbo.tb_Auth_CrudMenu WITH(UPDLOCK,HOLDLOCK)
        WHERE AppsId=@app AND IsDeleted=0 AND (RoutePath='/home' OR MenuCode=@code OR MenuName=N'首页'))
    BEGIN
        SET @gap=1;
        WHILE EXISTS (SELECT 1 FROM dbo.tb_Auth_CrudMenu WITH(UPDLOCK,HOLDLOCK)
            WHERE AppsId=@app AND ParentId=0 AND IsDeleted=0 AND SortIndex=@gap)
            SET @gap+=1;
        UPDATE dbo.tb_Auth_CrudMenu SET SortIndex=SortIndex+1
        WHERE AppsId=@app AND ParentId=0 AND IsDeleted=0 AND SortIndex>=1 AND SortIndex<@gap;
        INSERT dbo.tb_Auth_CrudMenu
            (AppsId,ParentId,MenuCode,MenuName,MenuType,IconName,RoutePath,SortIndex,
             OpenType,IsHided,AllowAny,IsDeleted,CreatorId,CreatorNic,CreateTime)
        VALUES (@app,0,@code,N'首页','menu','HomeOutlined','/home',1,0,0,1,0,0,'seed',SYSUTCDATETIME());
    END;
    IF NOT EXISTS (SELECT 1 FROM dbo.tb_Auth_CrudMenu WHERE AppsId=@app AND IsDeleted=0
        AND ParentId=0 AND MenuType='menu' AND RoutePath='/home' AND MenuName=N'首页' AND SortIndex=1 AND IsHided=0)
        THROW 51002,'Conflicting home menu',1;
    SET @app=CASE WHEN @app=@base THEN @bzss END;
END;
COMMIT;
