-- 在 LinkWinBzss 执行。需先完成两个名称回填脚本。与新版本 Bzss 接口同步切换。
SET XACT_ABORT ON;
SET NOCOUNT ON;
IF DB_NAME() <> N'LinkWinBzss' THROW 51000,'Expected LinkWinBzss',1;
BEGIN TRY
    BEGIN TRAN;
    DECLARE @lock int;
    EXEC @lock=LinkWinBase.sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',
        @LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
    IF @lock<0 THROW 51001,'Language configuration busy',1;
    DECLARE @cols int=(SELECT COUNT(*) FROM sys.columns WHERE object_id IN
        (OBJECT_ID('dbo.tb_Finis_FeeUnit'),OBJECT_ID('dbo.tb_Finis_FeeItem'))
        AND name IN ('NameCn','NameEn','NameAR'));
    IF @cols NOT IN (0,6) THROW 51002,'Unexpected partial fee schema',1;

    SELECT 'Finis.FeeUnit' AreaCode,Id,NameLtId,IsDeleted INTO #FeeLinks
    FROM dbo.tb_Finis_FeeUnit WITH(TABLOCKX,HOLDLOCK)
    UNION ALL SELECT 'Finis.FeeItem',Id,NameLtId,IsDeleted FROM dbo.tb_Finis_FeeItem WITH(TABLOCKX,HOLDLOCK);
    IF EXISTS (SELECT 1 FROM #FeeLinks WHERE NameLtId IS NULL OR NameLtId<=0)
        OR EXISTS (SELECT 1 FROM #FeeLinks GROUP BY NameLtId HAVING COUNT(*)>1)
        THROW 51003,'Missing or shared fee text ID',1;
    IF EXISTS (SELECT 1 FROM #FeeLinks f WHERE NOT EXISTS (
        SELECT 1 FROM LinkWinBase.dbo.tb_Basc_LangText t
        JOIN LinkWinBase.dbo.tb_Basc_LangArea a ON a.Id=t.AreaId
        JOIN LinkWinBase.dbo.tb_Auth_AppsInfo p ON p.Id=a.AppsId
        WHERE t.Id=f.NameLtId AND a.AreaCode=f.AreaCode AND a.AreaType=3 AND p.AppsCode='BZSS'
          AND a.IsDeleted=0 AND p.IsDeleted=0 AND t.IsDeleted=f.IsDeleted AND NULLIF(TRIM(t.DefaultVal),N'') IS NOT NULL))
        THROW 51004,'Invalid fee module, source text or deletion status',1;

    IF @cols=6
        EXEC sys.sp_executesql N'
        IF EXISTS (
            SELECT 1 FROM (
                SELECT NameLtId,NameCN,NameEN,NameAR FROM dbo.tb_Finis_FeeUnit
                UNION ALL SELECT NameLtId,NameCN,NameEN,NameAR FROM dbo.tb_Finis_FeeItem
            ) f JOIN LinkWinBase.dbo.tb_Basc_LangText t ON t.Id=f.NameLtId
            CROSS APPLY (VALUES (''zh'',TRIM(f.NameCN)),(''en'',TRIM(f.NameEN)),(''ar'',TRIM(f.NameAR))) v(code,val)
            WHERE (v.code=''zh'' AND v.val<>t.DefaultVal)
               OR (v.code<>''zh'' AND v.val<>N'''' AND NOT EXISTS (
                   SELECT 1 FROM LinkWinBase.dbo.tb_Basc_LangTextItem i
                   JOIN LinkWinBase.dbo.tb_Basc_Language l ON l.Id=i.LanguageId
                   WHERE i.LangTextId=t.Id AND i.IsDeleted=t.IsDeleted AND l.LangCode=v.code AND l.IsDeleted=0
                   AND NULLIF(TRIM(i.LangTextVal),N'''') IS NOT NULL
                   AND (i.LangTextVal=v.val OR v.val=t.DefaultVal OR (v.code=''ar'' AND v.val=TRIM(f.NameEN)))
               )))
            THROW 51005,''Unmigrated fee translation'',1;';

    -- 产品服务目录已完成迁移时保留新版视图，避免再次引用已删除的基础服务名称列。
    IF COL_LENGTH('dbo.tb_Base_Serv4Item','NameCn') IS NOT NULL
        AND COL_LENGTH('dbo.tb_Base_Serv4ItemCost','ServKindId') IS NULL
    EXEC sys.sp_executesql N'CREATE OR ALTER VIEW dbo.vw_Base_Serv4ItemCost
AS
SELECT a.Id, a.ServItemId, a.FeeItemId, a.SortIndex, a.PayType, a.IsNecessary,
       a.Remark, a.IsDeleted, a.CreatorId, a.CreatorNic, a.CreateTime,
       a.UpdaterId, a.UpdaterNic, a.UpdateTime, a.DeleterId, a.DeleterNic, a.DeleteTime,
       b.Code AS ServItemCode, b.NameEn AS ServItemNameEn, b.NameCn AS ServItemNameCn,
       b.SortIndex AS ServItemIndex,
       c.NameLtId AS FeeItemNameLtId, u.NameLtId AS FeeUnitNameLtId,
       c.SuppType, c.IsReimb, c.IsSale, c.IsBuy
FROM dbo.tb_Base_Serv4ItemCost AS a
INNER JOIN dbo.tb_Base_Serv4Item AS b ON b.Id = a.ServItemId
INNER JOIN dbo.tb_Finis_FeeItem AS c ON c.Id = a.FeeItemId
LEFT JOIN dbo.tb_Finis_FeeUnit AS u ON u.Id = c.FeeUnitId AND u.IsDeleted = 0;';
    IF @cols=6
    BEGIN
        ALTER TABLE dbo.tb_Finis_FeeUnit DROP COLUMN NameCN, NameEN, NameAR;
        ALTER TABLE dbo.tb_Finis_FeeItem DROP COLUMN NameCn, NameEn, NameAR;
    END;
    IF COLUMNPROPERTY(OBJECT_ID('dbo.tb_Finis_FeeUnit'),'NameLtId','AllowsNull')=1
        ALTER TABLE dbo.tb_Finis_FeeUnit ALTER COLUMN NameLtId int NOT NULL;
    IF COLUMNPROPERTY(OBJECT_ID('dbo.tb_Finis_FeeItem'),'NameLtId','AllowsNull')=1
        ALTER TABLE dbo.tb_Finis_FeeItem ALTER COLUMN NameLtId int NOT NULL;
    EXEC sys.sp_refreshview N'dbo.vw_Base_Serv4ItemCost';
    DROP TABLE #FeeLinks;
    COMMIT;
    SELECT @cols AS DroppedColumns;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
