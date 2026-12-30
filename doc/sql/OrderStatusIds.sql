-- SQLCMD，从项目根目录执行。保留业务值和原字段类型，不重建订单或货柜表。
:ON ERROR EXIT
SET XACT_ABORT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
IF DB_NAME() <> N'LinkWinBzss' THROW 51000, 'Expected LinkWinBzss', 1;
BEGIN TRANSACTION;
IF COL_LENGTH('dbo.tb_Order_BaseInfo','Status1i') IS NULL
    EXEC sys.sp_rename N'dbo.tb_Order_BaseInfo.Statusi', N'Status1i', N'COLUMN';
IF COL_LENGTH('dbo.tb_Order_BaseInfo','Status2i') IS NULL
    EXEC sys.sp_rename N'dbo.tb_Order_BaseInfo.Status1', N'Status2i', N'COLUMN';
IF COL_LENGTH('dbo.tb_OdrHy_Container','Status2i') IS NULL
    EXEC sys.sp_rename N'dbo.tb_OdrHy_Container.Statusi', N'Status2i', N'COLUMN';
IF COL_LENGTH('dbo.tb_Order_BaseInfo','Status1Id') IS NULL
    ALTER TABLE dbo.tb_Order_BaseInfo ADD Status1Id int NULL;
IF COL_LENGTH('dbo.tb_Order_BaseInfo','Status2Id') IS NULL
    ALTER TABLE dbo.tb_Order_BaseInfo ADD Status2Id int NULL;
IF COL_LENGTH('dbo.tb_OdrHy_Container','Status2Id') IS NULL
    ALTER TABLE dbo.tb_OdrHy_Container ADD Status2Id int NULL;
IF EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID('dbo.tb_OdrHy_Container')
    AND name='IX_tb_OdrHy_Container_Statusi_OrderId')
    EXEC sys.sp_rename N'dbo.tb_OdrHy_Container.IX_tb_OdrHy_Container_Statusi_OrderId',
        N'IX_tb_OdrHy_Container_Status2i_OrderId', N'INDEX';
GO

-- 按业务类型、子类、基础服务匹配，具体定义优先。跳过未匹配、同优先级歧义和旧流程。
;WITH Candidates AS (
    SELECT o.Id OrderId,d.Id,d.StatusLevel,d.Statusi,d.ParentId,d.ObjectType,d.Statuss,
           DENSE_RANK() OVER (PARTITION BY o.Id,d.StatusLevel,d.Statusi
                              ORDER BY d.ServKindId DESC,d.ServTypeId DESC) PriorityNo
    FROM dbo.tb_Order_BaseInfo o
    JOIN dbo.tb_Base_Serv6Status d ON d.ServKindId IN (0,o.ServKindId)
        AND d.ServTypeId IN (0,o.ServTypeId) AND d.IsDeleted=0
    WHERE ISNULL(o.IsDeleted,0)=0 AND o.Status2i>0 AND d.Statusi>0
      AND (d.ServItemId=0 OR EXISTS (
          SELECT 1 FROM dbo.tb_Base_Services s
          JOIN dbo.tb_Base_Serv4Item i ON i.Id=s.ServItemId AND i.IsDeleted=0 AND i.IsActived=1
          WHERE s.ServItemId=d.ServItemId AND s.ServNameId=o.ServNameId AND s.IsDeleted=0
            AND s.IsActived=1 AND i.ServKindId=o.ServKindId AND d.StatusLevel=2))
)
SELECT OrderId,StatusLevel,Statusi,MIN(Id) Id,MIN(ParentId) ParentId,MIN(ObjectType) ObjectType,MIN(Statuss) Statuss
INTO #OrderStates FROM Candidates WHERE PriorityNo=1
GROUP BY OrderId,StatusLevel,Statusi HAVING COUNT(*)=1;

UPDATE o SET Status1Id=p.Id,Status2Id=d.Id
FROM dbo.tb_Order_BaseInfo o
JOIN #OrderStates p ON p.OrderId=o.Id AND p.StatusLevel=1 AND p.Statusi=o.Status1i
JOIN #OrderStates d ON d.OrderId=o.Id AND d.StatusLevel=2 AND d.Statusi=o.Status2i AND d.ParentId=p.Id
WHERE o.Status1Id IS NULL AND o.Status2Id IS NULL;

UPDATE c SET Status2Id=d.Id
FROM dbo.tb_OdrHy_Container c
JOIN dbo.tb_Order_BaseInfo o ON o.Id=c.OrderId AND o.Status2Id IS NOT NULL
JOIN #OrderStates d ON d.OrderId=o.Id AND d.StatusLevel=2 AND d.Statusi=c.Status2i
WHERE c.Status2Id IS NULL AND c.Status2i>0 AND c.IsDeleted=0 AND (d.ObjectType=2 OR d.Statuss='Canceled');
DROP TABLE #OrderStates;

DECLARE @fields TABLE (TableName sysname,FieldName sysname,Label nvarchar(100));
INSERT @fields VALUES
    ('tb_Order_BaseInfo','Status1Id',N'一级状态定义 ID'),
    ('tb_Order_BaseInfo','Status1i',N'一级状态值'),
    ('tb_Order_BaseInfo','Status2Id',N'二级状态定义 ID'),
    ('tb_Order_BaseInfo','Status2i',N'二级状态值'),
    ('tb_OdrHy_Container','Status2Id',N'货柜二级状态定义 ID'),
    ('tb_OdrHy_Container','Status2i',N'货柜二级状态值');
DECLARE @t sysname,@c sysname,@label nvarchar(100);
WHILE EXISTS(SELECT 1 FROM @fields)
BEGIN
    SELECT TOP(1) @t=TableName,@c=FieldName,@label=Label FROM @fields;
    IF EXISTS(SELECT 1 FROM sys.extended_properties WHERE class=1 AND major_id=OBJECT_ID('dbo.'+@t)
        AND minor_id=COLUMNPROPERTY(major_id,@c,'ColumnId') AND name='MS_Description')
        EXEC sys.sp_updateextendedproperty N'MS_Description',@label,'SCHEMA','dbo','TABLE',@t,'COLUMN',@c;
    ELSE
        EXEC sys.sp_addextendedproperty N'MS_Description',@label,'SCHEMA','dbo','TABLE',@t,'COLUMN',@c;
    DELETE @fields WHERE TableName=@t AND FieldName=@c;
END;
GO
:r doc/sql/vw_Order_BaseInfoHy.sql
GO
COMMIT TRANSACTION;
