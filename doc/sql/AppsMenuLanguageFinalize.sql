-- 仅在新版 Base 已接管全部请求后执行。
SET XACT_ABORT ON;
IF DB_NAME()<>N'LinkWinBase' THROW 51000,'Expected LinkWinBase',1;
BEGIN TRY
    BEGIN TRAN;
    IF COL_LENGTH('dbo.tb_Auth_AppsMenu','MenuName') IS NOT NULL
    BEGIN
        EXEC(N'IF EXISTS(
            SELECT 1 FROM dbo.tb_Auth_AppsMenu a WITH(TABLOCKX,HOLDLOCK)
            LEFT JOIN dbo.tb_Basc_LangText t ON a.NameLtId=t.Id AND t.IsDeleted=a.IsDeleted
            LEFT JOIN dbo.tb_Basc_LangArea m ON t.AreaId=m.Id AND m.AppsId=0 AND m.AreaType=3 AND m.AreaCode=''Auth.AppsMenu'' AND m.IsDeleted=0
            WHERE m.Id IS NULL OR a.MenuName IS NULL OR t.DefaultVal<>a.MenuName OR
                (a.IsDeleted=0 AND (SELECT COUNT(DISTINCT l.LangCode) FROM dbo.tb_Basc_LangTextItem i
                JOIN dbo.tb_Basc_Language l ON i.LanguageId=l.Id AND l.IsDeleted=0
                WHERE i.IsDeleted=0 AND i.LangTextId=t.Id AND l.LangCode IN (''en'',''ar'') AND LEN(i.LangTextVal)>0)<>2))
            THROW 51001,''Verify names before dropping MenuName'',1;');
        IF EXISTS(SELECT NameLtId FROM dbo.tb_Auth_AppsMenu GROUP BY NameLtId HAVING COUNT(*)>1)
            THROW 51002,'Shared name',1;
        ALTER TABLE dbo.tb_Auth_AppsMenu ALTER COLUMN NameLtId int NOT NULL;
        ALTER TABLE dbo.tb_Auth_AppsMenu DROP COLUMN MenuName;
    END
    COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
