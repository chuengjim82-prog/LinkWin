CREATE OR ALTER VIEW [dbo].[vw_Base_Serv2Type]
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
on a.[ServKindId] = b.[Id]
