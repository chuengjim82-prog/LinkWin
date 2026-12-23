CREATE OR ALTER VIEW [dbo].[vw_Order_DefStatus]
as
SELECT a.[Id]
      ,a.[ServKindId]
      ,a.[ServTypeId]
      ,a.[StatusLevel]
      ,a.[ObjectType]
      ,a.[Statusi]
      ,a.[Statuss]
      ,a.[NameLtId]
      ,d.[DefaultVal] as [Name]
      ,a.[DisColor]
      ,a.[SortIndex]
      ,a.[IsVisibled]
      ,a.[IsFinished]
      ,a.[IsActived]
      ,a.[Remark]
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
      ,c.[Code] as ServTypeCode
      ,c.[NameLtId] as ServTypeNameLtId
      ,c.[SortIndex] as ServTypeIndex
FROM [dbo].[tb_Order_DefStatus] as a
left join [dbo].[tb_Base_Serv1Kind] as b
on a.[ServKindId] = b.[Id]
left join [dbo].[tb_Base_Serv2Type] as c
on a.[ServTypeId] = c.[Id]
left join [LinkWinBase].[dbo].[tb_Basc_LangText] as d
on a.[NameLtId] = d.[Id] and d.[IsDeleted] = 0;
