-- 海运通用二级状态。保留 30 的 ID，原待申报语言键随 31 使用。
SET XACT_ABORT ON;
SET NOCOUNT ON;
IF DB_NAME()<>'LinkWinBzss' THROW 51000,'Expected LinkWinBzss',1;
BEGIN TRANSACTION;
DECLARE @old int, @parent int, @decl int, @area int, @open int;
SELECT @old=Id,@parent=ParentId,@decl=NameLtId FROM dbo.tb_Base_Serv6Status WITH (UPDLOCK,HOLDLOCK)
 WHERE ServKindId=1 AND ServTypeId=0 AND ServItemId=0 AND StatusLevel=2 AND Statusi=30
 AND Statuss='PendingDecl' AND NxStatusiY=40 AND IsDeleted=0;
IF @@ROWCOUNT<>1 OR NOT EXISTS(SELECT 1 FROM dbo.tb_Base_Serv6Status WHERE Id=@parent AND StatusLevel=1 AND Statusi=3 AND IsDeleted=0)
 OR EXISTS(SELECT 1 FROM dbo.tb_Base_Serv6Status WHERE ServKindId=1 AND ServTypeId=0 AND StatusLevel=2 AND (Statusi=31 OR Statuss='PendingOpen'))
 THROW 51001,'Unexpected status configuration or already migrated',1;
IF EXISTS(SELECT 1 FROM dbo.tb_Order_BaseInfo o WITH(UPDLOCK,HOLDLOCK)
 JOIN dbo.tb_Order_Waybill w ON w.OrderId=o.Id AND w.IsDeleted=0
 WHERE o.Status2Id=@old AND o.IsDeleted=0 AND w.MasarSeenAt IS NOT NULL)
 OR EXISTS(SELECT 1 FROM dbo.tb_Base_Serv4ItemAttn WHERE ServStatusId=@old)
 OR EXISTS(SELECT 1 FROM dbo.tb_Base_Serv4ItemCost WHERE ServStatusId=@old)
 OR EXISTS(SELECT 1 FROM dbo.tb_Order_ServiceAttn WHERE ServStatusId=@old)
 OR EXISTS(SELECT 1 FROM dbo.tb_Order_ServiceCost WHERE ServStatusId=@old)
 THROW 51002,'Review references to old declaration stage before migration',1;
SELECT @area=AreaId FROM LinkWinBase.dbo.tb_Basc_LangText WHERE Id=@decl AND TextCode='1.0.2.PendingDecl' AND IsDeleted=0;
IF @area IS NULL OR EXISTS(SELECT 1 FROM LinkWinBase.dbo.tb_Basc_LangText WITH(UPDLOCK,HOLDLOCK)
 WHERE AreaId=@area AND TextCode='1.0.2.PendingOpen') THROW 51003,'Check status language keys',1;
INSERT LinkWinBase.dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
VALUES(@area,'1.0.2.PendingOpen','PendingOpen',N'待上网',3,0,1,N'管理员',GETUTCDATE());
SET @open=SCOPE_IDENTITY();
INSERT LinkWinBase.dbo.tb_Basc_LangTextItem(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT @open,Id,CASE LangCode WHEN 'en' THEN N'Awaiting MASAR availability' ELSE N'بانتظار الإتاحة على مسار' END,0,1,N'管理员',GETUTCDATE()
FROM LinkWinBase.dbo.tb_Basc_Language WHERE LangCode IN ('en','ar') AND IsDeleted=0;
IF @@ROWCOUNT<>2 THROW 51004,'Check enabled languages',1;
UPDATE dbo.tb_Base_Serv6Status SET Statuss='PendingOpen',NameLtId=@open,NameLtCn=N'待上网',DisColor='geekblue',
 NxStatusiY=31,NxStatusiN=90,SortIndex=3,UpdaterId=1,UpdaterNic=N'管理员',UpdateTime=GETUTCDATE() WHERE Id=@old;
INSERT dbo.tb_Base_Serv6Status(ParentId,ServKindId,ServTypeId,ServItemId,StatusLevel,ObjectType,Statusi,Statuss,NxStatusiY,NxStatusiN,
 NameLtId,NameLtCn,DisColor,SortIndex,CanCancel,IsVisibled,IsFinished,IsActived,IsDeleted,CreatorId,CreatorNic,CreateTime)
VALUES(@parent,1,0,0,2,1,31,'PendingDecl',40,90,@decl,N'待申报','blue',4,1,1,0,1,0,1,N'管理员',GETUTCDATE());
UPDATE s SET SortIndex=v.seq,UpdaterId=1,UpdaterNic=N'管理员',UpdateTime=GETUTCDATE()
FROM dbo.tb_Base_Serv6Status s JOIN (VALUES(40,5),(41,6),(42,7),(43,8),(44,9),(45,10),(80,11),(90,12)) v(i,seq) ON v.i=s.Statusi
WHERE s.StatusLevel=2 AND s.ServKindId=1 AND s.ServTypeId=0 AND s.ServItemId=0 AND s.IsDeleted=0;
IF @@ROWCOUNT<>8 THROW 51005,'Check sea order stages',1;
UPDATE t SET SortIndex=s.SortIndex FROM LinkWinBase.dbo.tb_Basc_LangText t JOIN dbo.tb_Base_Serv6Status s ON t.Id=s.NameLtId
WHERE t.AreaId=@area AND s.StatusLevel=2 AND s.ServKindId=1 AND s.ServTypeId=0 AND s.ServItemId=0 AND s.IsDeleted=0 AND s.SortIndex>=4;
IF @@ROWCOUNT<>9 THROW 51006,'Check status translations',1;
SELECT Id,Statusi,Statuss,NameLtCn,SortIndex,NxStatusiY,NxStatusiN FROM dbo.tb_Base_Serv6Status
WHERE StatusLevel=2 AND ServKindId=1 AND ServTypeId=0 AND IsDeleted=0 ORDER BY SortIndex;
COMMIT;
