CREATE OR ALTER VIEW [dbo].[vw_Finis_FeeItemX]
as
SELECT a.[Id]
      ,a.[ServKindId]
      ,a.[ServTypeId]
      ,a.[ServItemId]
      ,a.[FeeItemId]
      ,a.[SortIndex]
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
      ,s.[Code] as ServItemCode
      ,s.[NameLtId] as ServItemNameLtId
      ,s.[SortIndex] as ServItemIndex
      ,d.[NameLtId] as FeeItemNameLtId
      ,d.[SortIndex] as FeeItemIndex
      ,d.[FeeUnitId]
      ,d.[FeeUnitNameLtId]
      ,d.[FeeUnitIndex]
      ,d.[SuppType]
      ,d.[IsReimb]
      ,d.[IsSale]
      ,d.[IsBuy]
      ,d.[IsActived] as FeeItemIsActived
FROM [dbo].[tb_Finis_FeeItemX] as a
left join [dbo].[tb_Base_Serv1Kind] as b
on a.[ServKindId] = b.[Id]
left join [dbo].[tb_Base_Serv2Type] as c
on a.[ServTypeId] = c.[Id]
left join [dbo].[tb_Base_Serv4Item] as s
on a.[ServItemId] = s.[Id]
left join [dbo].[vw_Finis_FeeItem] as d
on a.[FeeItemId] = d.[Id];
