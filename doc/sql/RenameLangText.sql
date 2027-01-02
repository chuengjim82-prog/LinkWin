-- 在 LinkWinBase 执行。旧版主表须先完成 RenameLangItem.sql。
SET XACT_ABORT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET LOCK_TIMEOUT 10000;
IF DB_NAME()<>'LinkWinBase' THROW 51330,N'请连接 LinkWinBase',1;
BEGIN TRY
    BEGIN TRANSACTION;
    DECLARE @lock int;
    EXEC @lock=sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',@LockMode='Exclusive',
        @LockOwner='Transaction',@LockTimeout=10000;
    IF @lock<0 THROW 51331,N'语言维护正在使用',1;
    IF COL_LENGTH('dbo.tb_Basc_LangItem','DefaultVal') IS NULL
        THROW 51332,N'请先完成语言主表迁移',1;
    DECLARE @id int=OBJECT_ID('dbo.tb_Basc_LangTextItem','U');
    IF @id IS NOT NULL
    BEGIN
        IF OBJECT_ID('dbo.tb_Basc_LangText') IS NOT NULL OR COL_LENGTH('dbo.tb_Basc_LangTextItem','LangTextVal') IS NULL
            THROW 51333,N'目标表名已占用或译文结构异常',1;
        EXEC sys.sp_rename N'dbo.tb_Basc_LangTextItem',N'tb_Basc_LangText',N'OBJECT';
    END;
    SET @id=COALESCE(@id,OBJECT_ID('dbo.tb_Basc_LangText','U'));
    IF @id IS NULL OR @id<>OBJECT_ID('dbo.tb_Basc_LangText','U') OR COL_LENGTH('dbo.tb_Basc_LangText','LangTextVal') IS NULL
        THROW 51334,N'请检查译文表',1;
    IF COL_LENGTH('dbo.tb_Basc_LangText','LangTextId') IS NOT NULL
        EXEC sys.sp_rename N'dbo.tb_Basc_LangText.LangTextId',N'LangItemId',N'COLUMN';
    IF NOT EXISTS(SELECT 1 FROM sys.columns WHERE object_id=@id AND name='LangItemId' AND is_nullable=0 AND TYPE_NAME(user_type_id)='int')
        THROW 51335,N'译文关联字段错误',1;
    IF EXISTS(SELECT 1 FROM sys.key_constraints WHERE parent_object_id=@id AND name='PK_TB_BASC_LANGTEXTITEM')
        EXEC sys.sp_rename N'dbo.PK_TB_BASC_LANGTEXTITEM',N'PK_TB_BASC_LANGTEXT',N'OBJECT';
    IF EXISTS(SELECT 1 FROM sys.indexes WHERE object_id=@id AND name='IX_tb_Basc_LangTextItem_LangTextId')
        EXEC sys.sp_rename N'dbo.tb_Basc_LangText.IX_tb_Basc_LangTextItem_LangTextId',N'IX_tb_Basc_LangText_LangItemId',N'INDEX';
    IF EXISTS(SELECT 1 FROM sys.indexes WHERE object_id=@id AND name='IX_tb_Basc_LangTextItem_LanguageId')
        EXEC sys.sp_rename N'dbo.tb_Basc_LangText.IX_tb_Basc_LangTextItem_LanguageId',N'IX_tb_Basc_LangText_LanguageId',N'INDEX';
    IF EXISTS(SELECT 1 FROM sys.indexes WHERE object_id=@id AND name='IX_tb_Basc_LangTextItem_IsDeleted')
        EXEC sys.sp_rename N'dbo.tb_Basc_LangText.IX_tb_Basc_LangTextItem_IsDeleted',N'IX_tb_Basc_LangText_IsDeleted',N'INDEX';

    -- 只替换两个依赖对象中的表名和列名，保留各环境的业务定义和授权。
    DECLARE @i int=1,@sql nvarchar(max),@pos int;
    WHILE @i<=2
    BEGIN
        SET @sql=CASE WHEN @i=1 THEN OBJECT_DEFINITION(OBJECT_ID('dbo.usp_LinkWinSeedMenu','P'))
            ELSE (SELECT definition FROM LinkWinDocs.sys.sql_modules WHERE object_id=OBJECT_ID('LinkWinDocs.dbo.vw_OcrAi_AiModel','V')) END;
        IF @sql IS NULL THROW 51336,N'未找到菜单过程或模型视图',1;
        IF CHARINDEX('tb_Basc_LangTextItem',@sql)>0 OR CHARINDEX('LangTextId',@sql)>0
        BEGIN
            SET @sql=REPLACE(REPLACE(@sql,'tb_Basc_LangTextItem','tb_Basc_LangText'),'LangTextId','LangItemId');
            SET @pos=CHARINDEX(CASE WHEN @i=1 THEN 'PROCEDURE' ELSE 'VIEW' END,UPPER(@sql));
            IF @pos NOT BETWEEN 1 AND 40 THROW 51337,N'请核对依赖定义开头',1;
            SET @sql=STUFF(@sql,1,@pos-1,N'ALTER ');
            IF @i=1 EXEC sys.sp_executesql @sql;
            ELSE EXEC LinkWinDocs.sys.sp_executesql @sql;
        END;
        SET @i+=1;
    END;
    EXEC sys.sp_executesql N'SELECT COUNT_BIG(*) AS Translations,COUNT_BIG(t.Id) AS Linked
        FROM dbo.tb_Basc_LangText i LEFT JOIN dbo.tb_Basc_LangItem t ON t.Id=i.LangItemId;
        SELECT COUNT_BIG(*) AS Models FROM LinkWinDocs.dbo.vw_OcrAi_AiModel;';
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF XACT_STATE()<>0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
