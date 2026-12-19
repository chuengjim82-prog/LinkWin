CREATE OR ALTER VIEW [dbo].[vw_Base_Services]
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
on a.[ServNameId] = c.[Id]
