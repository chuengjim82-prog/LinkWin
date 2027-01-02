-- 在 LinkWinBase 执行。先部署版本列，再启动新版 Base、Bzss。
SET XACT_ABORT ON;
SET LOCK_TIMEOUT 10000;
IF DB_NAME()<>'LinkWinBase' THROW 51410,N'请连接 LinkWinBase',1;
BEGIN TRY
    BEGIN TRANSACTION;
    DECLARE @lock int;
    EXEC @lock=sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',@LockMode='Exclusive',
        @LockOwner='Transaction',@LockTimeout=10000;
    IF @lock<0 THROW 51411,N'语言维护正在使用',1;
    DECLARE @tables TABLE(Name sysname PRIMARY KEY);
    INSERT @tables VALUES ('tb_Basc_Language'),('tb_Basc_LangArea'),('tb_Basc_LangItem'),('tb_Basc_LangText');
    DECLARE @sql nvarchar(max)=N'';
    SELECT @sql+=N'ALTER TABLE dbo.'+QUOTENAME(Name)+N' ADD CacheVersion rowversion NOT NULL;'+CHAR(10)
    FROM @tables WHERE COL_LENGTH('dbo.'+Name,'CacheVersion') IS NULL;
    IF @sql<>N'' EXEC sys.sp_executesql @sql;
    IF EXISTS(SELECT 1 FROM @tables t WHERE NOT EXISTS(SELECT 1 FROM sys.columns c
        WHERE c.object_id=OBJECT_ID('dbo.'+t.Name,'U') AND c.name='CacheVersion'
        AND c.system_type_id=189 AND c.is_nullable=0))
        THROW 51412,N'语言缓存版本列类型不正确',1;
    COMMIT;
END TRY
BEGIN CATCH
    IF XACT_STATE()<>0 ROLLBACK;
    THROW;
END CATCH;
