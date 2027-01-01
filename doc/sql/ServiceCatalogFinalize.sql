-- 在 LinkWinBzss 运行。先执行 ServiceCatalogLanguage.sql 并复核译文。
SET XACT_ABORT ON;
SET NOCOUNT ON;
IF DB_NAME()<>N'LinkWinBzss' THROW 51000,'Expected LinkWinBzss',1;
BEGIN TRY
    BEGIN TRAN;
    DECLARE @lock int;
    EXEC @lock=LinkWinBase.sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',
        @LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
    IF @lock<0 THROW 51001,'Language configuration busy',1;

    DECLARE @cols int=(SELECT COUNT(*) FROM sys.columns WHERE object_id IN (
        OBJECT_ID('dbo.tb_Base_Serv1Kind'),
        OBJECT_ID('dbo.tb_Base_Serv2Type'),
        OBJECT_ID('dbo.tb_Base_Serv3Name'),
        OBJECT_ID('dbo.tb_Base_Serv4Item'))
        AND name IN ('NameCn','NameEn','NameAR'));
    IF @cols NOT IN (0,12) THROW 51002,'Unexpected partial catalog schema',1;

    SELECT 'Base.Serv1Kind' AreaCode,Id,NameLtId,IsDeleted INTO #CatalogLinks
    FROM dbo.tb_Base_Serv1Kind WITH(TABLOCKX,HOLDLOCK)
    UNION ALL
    SELECT 'Base.Serv2Type' AreaCode,Id,NameLtId,IsDeleted
    FROM dbo.tb_Base_Serv2Type WITH(TABLOCKX,HOLDLOCK)
    UNION ALL
    SELECT 'Base.Serv3Name' AreaCode,Id,NameLtId,IsDeleted
    FROM dbo.tb_Base_Serv3Name WITH(TABLOCKX,HOLDLOCK)
    UNION ALL
    SELECT 'Base.Serv4Item' AreaCode,Id,NameLtId,IsDeleted
    FROM dbo.tb_Base_Serv4Item WITH(TABLOCKX,HOLDLOCK);
    IF EXISTS(SELECT 1 FROM #CatalogLinks GROUP BY NameLtId HAVING COUNT(*)>1)
        THROW 51003,'Duplicate catalog text ID',1;
    IF EXISTS(SELECT 1 FROM #CatalogLinks f WHERE NOT EXISTS (
        SELECT 1 FROM LinkWinBase.dbo.tb_Basc_LangText t
        JOIN LinkWinBase.dbo.tb_Basc_LangArea a ON a.Id=t.AreaId
        JOIN LinkWinBase.dbo.tb_Auth_AppsInfo p ON p.Id=a.AppsId
        WHERE t.Id=f.NameLtId AND t.IsDeleted=f.IsDeleted AND NULLIF(TRIM(t.DefaultVal),N'') IS NOT NULL
        AND a.AreaCode=f.AreaCode AND a.AreaType=3 AND a.IsDeleted=0 AND p.AppsCode='BZSS' AND p.IsDeleted=0))
        THROW 51004,'Missing or invalid catalog text',1;
    IF @cols=12
        EXEC sys.sp_executesql N'
        IF EXISTS (
            SELECT 1 FROM (
                SELECT NameLtId,NameCn,NameEn,NameAR FROM dbo.tb_Base_Serv1Kind
                UNION ALL
                SELECT NameLtId,NameCn,NameEn,NameAR FROM dbo.tb_Base_Serv2Type
                UNION ALL
                SELECT NameLtId,NameCn,NameEn,NameAR FROM dbo.tb_Base_Serv3Name
                UNION ALL
                SELECT NameLtId,NameCn,NameEn,NameAR FROM dbo.tb_Base_Serv4Item
            ) f JOIN LinkWinBase.dbo.tb_Basc_LangText t ON t.Id=f.NameLtId
            CROSS APPLY (VALUES (''en'',TRIM(f.NameEn)),(''ar'',TRIM(f.NameAR))) v(code,val)
            WHERE TRIM(f.NameCn)<>t.DefaultVal OR NOT EXISTS (
                SELECT 1 FROM LinkWinBase.dbo.tb_Basc_LangTextItem i
                JOIN LinkWinBase.dbo.tb_Basc_Language l ON l.Id=i.LanguageId
                WHERE i.LangTextId=t.Id AND i.IsDeleted=t.IsDeleted AND l.LangCode=v.code AND l.IsDeleted=0
                    AND NULLIF(TRIM(i.LangTextVal),N'''') IS NOT NULL
                    AND (NULLIF(v.val,N'''') IS NULL OR v.val=t.DefaultVal OR i.LangTextVal=v.val)
            )) THROW 51005,''Unmigrated catalog name or translation'',1;';

    EXEC sys.sp_executesql N'CREATE OR ALTER VIEW [dbo].[vw_Base_Serv2Type]
as
SELECT a.[Id]
      ,a.[ServKindId]
      ,a.[Code]
      ,a.[NameLtId]
      ,a.[SortIndex]
      ,a.[Remark]
      ,a.[IsActived]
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
FROM [dbo].[tb_Base_Serv2Type] as a
inner join [dbo].[tb_Base_Serv1Kind] as b
on a.[ServKindId] = b.[Id]';

    EXEC sys.sp_executesql N'-- 海运订单列表，一单一行。
CREATE OR ALTER VIEW dbo.vw_Order_BaseInfoHy
AS
WITH Boxes AS (
    SELECT OrderId, COUNT(*) AS ContainerCount,
           COUNT(ReleasedAt) AS ReleasedCount,
           COUNT(SignedTime) AS SignedCount,
           COUNT(ReturnedTime) AS ReturnedCount,
           COUNT(ReturnedPortTime) AS ReturnedPortCount,
           COUNT(ClosedAt) AS ClosedCount,
           COUNT(CASE WHEN Statusi = 80 AND ClosedAt IS NULL THEN 1 END) AS PendingReturnCount
    FROM dbo.tb_OdrHy_Container
    WHERE IsDeleted = 0
    GROUP BY OrderId
), Goods AS (
    SELECT OrderId, COUNT(*) AS GoodsLineCount
    FROM dbo.tb_OdrHy_GoodsInfo
    WHERE IsDeleted = 0
    GROUP BY OrderId
)
SELECT o.Id, o.OrderNo, o.OrderDate, o.CustomerId, c.NameCn AS CustomerName,
       o.ServKindId, k.NameLtId AS ServKindNameLtId,
       o.ServTypeId, t.NameLtId AS ServTypeNameLtId, o.ServNameId, p.NameLtId AS ServNameLtId,
       o.XsBjInfoId, o.SalesId, o.OperatorId, o.Statusi, o.Status1, o.ClosedAt, o.Remark,
       w.WaybillNo, w.CarrierId, w.Vessel, w.VoyageNo,
       w.OriginPortName, w.DestPortName, w.CustomsPortId, w.CustomsId, w.ConsigneeId, w.ConsigneeName,
       w.ETA, w.ArrivedAt, w.DischargedAt, w.DeclarationNo, w.SplitAt,
       COALESCE(b.ContainerCount, 0) AS ContainerCount,
       COALESCE(b.ReleasedCount, 0) AS ReleasedCount,
       COALESCE(b.SignedCount, 0) AS SignedCount,
       COALESCE(b.PendingReturnCount, 0) AS PendingReturnCount,
       COALESCE(b.ReturnedCount, 0) AS ReturnedCount,
       COALESCE(b.ReturnedPortCount, 0) AS ReturnedPortCount,
       COALESCE(b.ClosedCount, 0) AS ClosedCount,
       i.Id AS InvoiceId, i.InvoiceNo, i.InvoiceDate, i.Currency AS InvoiceCurrency, i.TtlAmount AS InvoiceAmount,
       COALESCE(g.GoodsLineCount, 0) AS GoodsLineCount
FROM dbo.tb_Order_BaseInfo AS o
JOIN dbo.tb_Base_Serv1Kind AS k ON k.Id = o.ServKindId AND k.Code = ''HY''
LEFT JOIN dbo.tb_Base_Customer AS c ON c.Id = o.CustomerId
LEFT JOIN dbo.tb_Base_Serv2Type AS t ON t.Id = o.ServTypeId
LEFT JOIN dbo.tb_Base_Serv3Name AS p ON p.Id = o.ServNameId
LEFT JOIN dbo.tb_Order_Waybill AS w ON w.OrderId = o.Id AND w.IsDeleted = 0
LEFT JOIN Boxes AS b ON b.OrderId = o.Id
LEFT JOIN dbo.tb_Order_Invoice AS i ON i.OrderId = o.Id AND i.IsDeleted = 0
LEFT JOIN Goods AS g ON g.OrderId = o.Id
WHERE o.IsDeleted = 0;';

    EXEC sys.sp_executesql N'CREATE OR ALTER VIEW [dbo].[vw_Base_Services]
as
SELECT a.[Id]
      ,a.[ServNameId]
      ,a.[ServItemId]
      ,a.[SortIndex]
      ,a.[Remark]
      ,a.[IsActived]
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
      ,b.[Code] as ServItemCode
      ,b.[NameLtId] as ServItemNameLtId
      ,b.[SortIndex] as ServItemIndex
      ,c.[Code] as ServNameCode
      ,c.[NameLtId] as ServNameNameLtId
      ,c.[SortIndex] as ServNameIndex
FROM [dbo].[tb_Base_Services] as a
inner join [dbo].[tb_Base_Serv4Item] as b
on a.[ServItemId] = b.[Id]
inner join [dbo].[tb_Base_Serv3Name] as c
on a.[ServNameId] = c.[Id]';

    EXEC sys.sp_executesql N'CREATE OR ALTER VIEW [dbo].[vw_Base_Serv3Name]
as
SELECT a.[Id]
      ,a.[ServKindId]
      ,a.[Code]
      ,a.[NameLtId]
      ,a.[SortIndex]
      ,a.[IsSale]
      ,a.[IsBuy]
      ,a.[Remark]
      ,a.[IsActived]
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
FROM [dbo].[tb_Base_Serv3Name] as a
inner join [dbo].[tb_Base_Serv1Kind] as b
on a.[ServKindId] = b.[Id]';

    -- 已执行 Serv4ItemCostKind.sql 的库保留按业务类型查询的现行视图。
    IF COL_LENGTH('dbo.tb_Base_Serv4ItemCost','ServKindId') IS NULL
    EXEC sys.sp_executesql N'CREATE OR ALTER VIEW dbo.vw_Base_Serv4ItemCost
AS
SELECT a.Id, a.ServItemId, a.FeeItemId, a.SortIndex, a.PayType, a.IsNecessary,
       a.Remark, a.IsDeleted, a.CreatorId, a.CreatorNic, a.CreateTime,
       a.UpdaterId, a.UpdaterNic, a.UpdateTime, a.DeleterId, a.DeleterNic, a.DeleteTime,
       b.Code AS ServItemCode, b.NameLtId AS ServItemNameLtId,
       b.SortIndex AS ServItemIndex,
       c.NameLtId AS FeeItemNameLtId, u.NameLtId AS FeeUnitNameLtId,
       c.SuppType, c.IsReimb, c.IsSale, c.IsBuy
FROM dbo.tb_Base_Serv4ItemCost AS a
INNER JOIN dbo.tb_Base_Serv4Item AS b ON b.Id = a.ServItemId
INNER JOIN dbo.tb_Finis_FeeItem AS c ON c.Id = a.FeeItemId
LEFT JOIN dbo.tb_Finis_FeeUnit AS u ON u.Id = c.FeeUnitId AND u.IsDeleted = 0;';

    IF @cols=12
    BEGIN
        ALTER TABLE dbo.tb_Base_Serv1Kind DROP COLUMN NameCn,NameEn,NameAR;
        ALTER TABLE dbo.tb_Base_Serv2Type DROP COLUMN NameCn,NameEn,NameAR;
        ALTER TABLE dbo.tb_Base_Serv3Name DROP COLUMN NameCn,NameEn,NameAR;
        ALTER TABLE dbo.tb_Base_Serv4Item DROP COLUMN NameCn,NameEn,NameAR;
    END;
    IF COLUMNPROPERTY(OBJECT_ID('dbo.tb_Base_Serv1Kind'),'NameLtId','AllowsNull')=1
        ALTER TABLE dbo.tb_Base_Serv1Kind ALTER COLUMN NameLtId int NOT NULL;
    IF COLUMNPROPERTY(OBJECT_ID('dbo.tb_Base_Serv2Type'),'NameLtId','AllowsNull')=1
        ALTER TABLE dbo.tb_Base_Serv2Type ALTER COLUMN NameLtId int NOT NULL;
    IF COLUMNPROPERTY(OBJECT_ID('dbo.tb_Base_Serv3Name'),'NameLtId','AllowsNull')=1
        ALTER TABLE dbo.tb_Base_Serv3Name ALTER COLUMN NameLtId int NOT NULL;
    IF COLUMNPROPERTY(OBJECT_ID('dbo.tb_Base_Serv4Item'),'NameLtId','AllowsNull')=1
        ALTER TABLE dbo.tb_Base_Serv4Item ALTER COLUMN NameLtId int NOT NULL;
    EXEC sys.sp_refreshview N'dbo.vw_Base_Serv2Type';
    EXEC sys.sp_refreshview N'dbo.vw_Order_BaseInfoHy';
    EXEC sys.sp_refreshview N'dbo.vw_Base_Services';
    EXEC sys.sp_refreshview N'dbo.vw_Base_Serv3Name';
    EXEC sys.sp_refreshview N'dbo.vw_Base_Serv4ItemCost';
    DROP TABLE #CatalogLinks;
    COMMIT;
    SELECT @cols AS DroppedColumns;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
