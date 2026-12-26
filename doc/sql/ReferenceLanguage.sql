-- LinkWinBase，初始化国家、城市和币种的公共数据模块。已有名称由各表的迁移脚本保留。
SET XACT_ABORT ON;
SET NOCOUNT ON;
IF DB_NAME()<>N'LinkWinBase' THROW 51000,'Expected LinkWinBase',1;
BEGIN TRY
    BEGIN TRAN;
    DECLARE @lock int;
    EXEC @lock=LinkWinBase.sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',
        @LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
    IF @lock<0 THROW 51001,'Language configuration busy',1;
    DECLARE @app int=0,@creator int,@nick varchar(50),@now datetime=SYSUTCDATETIME();
    SELECT TOP 1 @creator=Id,@nick=NickName FROM dbo.tb_Auth_User WHERE IsAdmin=1 AND IsDeleted=0 ORDER BY Id;
    IF @creator IS NULL OR @nick IS NULL THROW 51002,'Missing administrator',1;
    CREATE TABLE #areas(Code varchar(50) PRIMARY KEY, Title nvarchar(50), AreaId int);
    IF EXISTS (SELECT 1 FROM dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaType=3 AND AreaCode='Base.Country' AND IsDeleted=0)
        THROW 51008,'Run MigrateBascCountry.sql before reference initialization',1;
    IF EXISTS (SELECT 1 FROM dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaType=3 AND AreaCode='Base.Currency' AND IsDeleted=0)
        THROW 51009,'Run MigrateBascCurrency.sql before reference initialization',1;
    IF EXISTS (SELECT 1 FROM dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaType=3 AND AreaCode='Base.City' AND IsDeleted=0)
        THROW 51010,'Run MigrateBascCity.sql before reference initialization',1;
    INSERT #areas(Code,Title) VALUES ('Basc.Country',N'国家'),('Basc.City',N'城市'),('Basc.Currency',N'币种');
    INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT @app,0,3,Code,Title,0,0,@creator,@nick,@now FROM #areas s
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=@app AND a.IsDeleted=0 AND a.AreaCode=s.Code);
    UPDATE s SET AreaId=(SELECT Id FROM dbo.tb_Basc_LangArea a WHERE a.AppsId=@app AND a.IsDeleted=0 AND a.AreaCode=s.Code AND AreaType=3) FROM #areas s;
    IF EXISTS(SELECT 1 FROM #areas WHERE AreaId IS NULL) THROW 51003,'Expected data areas',1;

    DROP TABLE #areas;
    COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
