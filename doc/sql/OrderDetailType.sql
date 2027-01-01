-- 在 LinkWinBzss 执行。保留已配置的明细类型和已有订单的全部明细。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinBzss' THROW 51000, 'Expected LinkWinBzss', 1;
BEGIN TRANSACTION;
SELECT Id, NameLtId, ServKindNameLtId INTO #BeforeTypes FROM dbo.vw_Base_Serv2Type;
IF COL_LENGTH('dbo.tb_Base_Serv2Type','DetailType') IS NULL
BEGIN
    ALTER TABLE dbo.tb_Base_Serv2Type ADD DetailType tinyint NOT NULL
        CONSTRAINT DF_tb_Base_Serv2Type_DetailType DEFAULT (2) WITH VALUES;
    EXEC(N'UPDATE t SET DetailType=1 FROM dbo.tb_Base_Serv2Type t
        JOIN dbo.tb_Base_Serv1Kind k ON k.Id=t.ServKindId
        WHERE k.Code=''HY'' AND t.Code=''JZX'';');
END;
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id=OBJECT_ID('dbo.tb_Base_Serv2Type')
    AND name='DetailType' AND TYPE_NAME(user_type_id)='tinyint' AND is_nullable=0)
    THROW 51001, 'Unexpected DetailType column', 1;
IF OBJECT_ID('dbo.CK_tb_Base_Serv2Type_DetailType','C') IS NULL
    EXEC(N'ALTER TABLE dbo.tb_Base_Serv2Type WITH CHECK ADD CONSTRAINT CK_tb_Base_Serv2Type_DetailType CHECK(DetailType IN (1,2,3));');
EXEC(N'CREATE OR ALTER VIEW [dbo].[vw_Base_Serv2Type]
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
      ,a.NameLtCn,b.NameLtCn AS ServKindNameLtCn
      ,a.DetailType
FROM [dbo].[tb_Base_Serv2Type] as a
inner join [dbo].[tb_Base_Serv1Kind] as b
on a.[ServKindId] = b.[Id]');
IF EXISTS(SELECT * FROM #BeforeTypes EXCEPT SELECT Id,NameLtId,ServKindNameLtId FROM dbo.vw_Base_Serv2Type)
    OR EXISTS(SELECT Id,NameLtId,ServKindNameLtId FROM dbo.vw_Base_Serv2Type EXCEPT SELECT * FROM #BeforeTypes)
    OR (SELECT COUNT_BIG(*) FROM #BeforeTypes)<>(SELECT COUNT_BIG(*) FROM dbo.vw_Base_Serv2Type)
    THROW 51002, 'Subtype view changed existing rows', 1;
DROP TABLE #BeforeTypes;
COMMIT TRANSACTION;
