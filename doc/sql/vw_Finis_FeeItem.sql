CREATE OR ALTER VIEW [dbo].[vw_Finis_FeeItem]
as
SELECT a.[Id]
      ,a.[NameLtId]
      ,a.[SortIndex]
      ,a.[FeeUnitId]
      ,a.[SuppType]
      ,a.[IsReimb]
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
      ,b.[NameLtId] as FeeUnitNameLtId
      ,b.[SortIndex] as FeeUnitIndex
FROM [dbo].[tb_Finis_FeeItem] as a
left join [dbo].[tb_Finis_FeeUnit] as b
on a.[FeeUnitId] = b.[Id] and b.[IsDeleted] = 0;
