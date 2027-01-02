-- 在 LinkWinBase 执行。与新版 Base、Bzss、Docs 一同切换，不创建旧名同义词。
SET XACT_ABORT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET LOCK_TIMEOUT 10000;
IF DB_NAME() <> 'LinkWinBase' THROW 51300,N'请连接 LinkWinBase',1;
-- 后续迁移已将旧主表名用于译文，禁止再次按旧主表处理。
IF COL_LENGTH('dbo.tb_Basc_LangItem','DefaultVal') IS NOT NULL
    AND COL_LENGTH('dbo.tb_Basc_LangText','LangItemId') IS NOT NULL
    AND COL_LENGTH('dbo.tb_Basc_LangText','LangTextVal') IS NOT NULL RETURN;
BEGIN TRY
    BEGIN TRANSACTION;
    DECLARE @old int=OBJECT_ID('dbo.tb_Basc_LangText','U'), @id int=OBJECT_ID('dbo.tb_Basc_LangItem','U');
    IF (@old IS NULL AND @id IS NULL) OR (@old IS NOT NULL AND @id IS NOT NULL)
        THROW 51301,N'请核对语言主表名称',1;
    IF @old IS NOT NULL
    BEGIN
        EXEC sys.sp_rename N'dbo.tb_Basc_LangText',N'tb_Basc_LangItem',N'OBJECT';
        SET @id=@old;
    END;
    IF OBJECT_ID('dbo.tb_Basc_LangText') IS NOT NULL OR ISNULL(OBJECT_ID('dbo.tb_Basc_LangItem','U'),-1)<>@id
        THROW 51302,N'语言主表改名失败',1;
    IF EXISTS(SELECT 1 FROM sys.key_constraints WHERE parent_object_id=@id AND name='PK_TB_BASC_LANGTEXT')
        EXEC sys.sp_rename N'dbo.PK_TB_BASC_LANGTEXT',N'PK_TB_BASC_LANGITEM',N'OBJECT';

    -- 保留各环境的过程与视图定义，保护译文明细表名称。
    DECLARE @i int=1,@sql nvarchar(max),@start int;
    WHILE @i<=2
    BEGIN
        SET @sql=CASE WHEN @i=1 THEN OBJECT_DEFINITION(OBJECT_ID('dbo.usp_LinkWinSeedMenu','P'))
            ELSE (SELECT definition FROM LinkWinDocs.sys.sql_modules WHERE object_id=OBJECT_ID('LinkWinDocs.dbo.vw_OcrAi_AiModel','V')) END;
        IF @sql IS NULL OR CHARINDEX(N'#DETAIL#',@sql)>0 THROW 51303,N'无法核对菜单过程或模型视图',1;
        SET @sql=REPLACE(@sql,N'tb_Basc_LangTextItem',N'#DETAIL#');
        IF CHARINDEX(N'tb_Basc_LangText',@sql)>0
        BEGIN
            SET @start=CHARINDEX('CREATE',UPPER(@sql));
            IF @start=0 OR LTRIM(REPLACE(REPLACE(SUBSTRING(@sql,1,@start-1),CHAR(13),''),CHAR(10),''))<>''
                THROW 51304,N'请检查对象定义开头',1;
            SET @sql=STUFF(@sql,@start,6,'ALTER');
            SET @sql=REPLACE(REPLACE(@sql,N'tb_Basc_LangText',N'tb_Basc_LangItem'),N'#DETAIL#',N'tb_Basc_LangTextItem');
            IF @i=1 EXEC sys.sp_executesql @sql;
            ELSE EXEC LinkWinDocs.sys.sp_executesql @sql;
        END;
        SET @i+=1;
    END;
    EXEC sys.sp_executesql N'SELECT COUNT_BIG(*) AS Items FROM dbo.tb_Basc_LangItem;
        SELECT COUNT_BIG(*) AS Translations FROM dbo.tb_Basc_LangTextItem;
        SELECT COUNT_BIG(*) AS Models FROM LinkWinDocs.dbo.vw_OcrAi_AiModel;';
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
