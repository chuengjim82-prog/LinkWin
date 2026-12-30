CREATE OR ALTER VIEW [dbo].[vw_Base_Serv6Status]
as
SELECT a.[Id]
      ,a.[ServKindId]
      ,a.[ServTypeId]
      ,a.[ServItemId]
      ,a.[ParentId]
      ,a.[NxStatusiY]
      ,a.[NxStatusiN]
      ,a.[CanCancel]
      ,a.[StatusLevel]
      ,a.[ObjectType]
      ,a.[Statusi]
      ,a.[Statuss]
      ,a.[NameLtId]
      ,d.[DefaultVal] as [Statust]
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
      ,i.[Code] as ServItemCode
      ,i.[NameLtId] as ServItemNameLtId
      ,i.[SortIndex] as ServItemIndex
      ,i.[IsActived] as ServItemActived
FROM [dbo].[tb_Base_Serv6Status] as a
left join [dbo].[tb_Base_Serv1Kind] as b
on a.[ServKindId] = b.[Id]
left join [dbo].[tb_Base_Serv2Type] as c
on a.[ServTypeId] = c.[Id]
left join [dbo].[tb_Base_Serv4Item] as i
on a.[ServItemId] = i.[Id]
left join [LinkWinBase].[dbo].[tb_Basc_LangText] as d
on a.[NameLtId] = d.[Id] and d.[IsDeleted] = 0;
