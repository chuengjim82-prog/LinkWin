-- 订单状态管理表.xlsx Sheet1 A1:P19. 一级排序不变，待上网 Y 按确认改为 31。仅用于空状态库。
SET XACT_ABORT ON;
SET NOCOUNT ON;
BEGIN TRANSACTION;
IF DB_NAME() <> 'LinkWinBzss' OR EXISTS (SELECT 1 FROM dbo.tb_Base_Serv6Status WITH(TABLOCKX,HOLDLOCK))
    THROW 51000,'Expected empty LinkWinBzss business status definition table',1;
DECLARE @area int=(SELECT Id FROM LinkWinBase.dbo.tb_Basc_LangArea WHERE AreaCode='Base.Serv6Status' AND IsDeleted=0 AND AppsId=2);
IF @area IS NULL OR EXISTS(SELECT 1 FROM LinkWinBase.dbo.tb_Basc_LangText WITH(UPDLOCK,HOLDLOCK) WHERE AreaId=@area)
    THROW 51001,'Check status language area',1;
DECLARE @s TABLE (lvl tinyint,parentValue int,kind int,subtype int,obj int,i int,code varchar(50),y int,n int,
 zh nvarchar(100),en nvarchar(100),ar nvarchar(100),color varchar(50),seq tinyint,cancel bit,visible bit,finished bit,active bit,
 textKey AS CONCAT(kind,'.',subtype,'.',lvl,'.',code));
INSERT @s VALUES
(1,0,1,0,1,1,'Pending',2,9,N'待确认',N'Pending confirmation',N'بانتظار التأكيد','gold',1,1,1,0,1),
(2,1,1,0,1,10,'Pending',20,90,N'待确认',N'Pending confirmation',N'بانتظار التأكيد','gold',1,1,1,0,1),
(1,0,1,0,1,2,'PendingDocs',3,9,N'待审核',N'Pending review',N'بانتظار المراجعة','orange',2,1,1,0,1),
(2,2,1,0,1,20,'PendingDocs',30,90,N'待审核',N'Pending review',N'بانتظار المراجعة','orange',2,1,1,0,1),
(1,0,1,0,1,3,'PendingDecl',4,9,N'待申报',N'Pending declaration',N'بانتظار تقديم البيان الجمركي','blue',3,1,1,0,1),
(2,3,1,0,1,30,'PendingOpen',31,90,N'待上网',N'Awaiting MASAR availability',N'بانتظار الإتاحة على مسار','geekblue',3,1,1,0,1),
(2,3,1,0,1,31,'PendingDecl',40,90,N'待申报',N'Pending declaration',N'بانتظار تقديم البيان الجمركي','blue',4,1,1,0,1),
(1,0,1,0,2,4,'Executing',8,0,N'执行中',N'In progress',N'قيد التنفيذ','processing',4,0,1,0,1),
(2,4,1,0,2,40,'Clearing',41,0,N'清关中',N'Customs clearance in progress',N'قيد التخليص الجمركي','cyan',5,0,1,0,1),
(2,4,1,0,2,41,'Inspect',42,90,N'查验中',N'Under inspection',N'قيد المعاينة','volcano',6,0,1,0,1),
(2,4,1,0,2,42,'PendingPick',43,0,N'待提柜',N'Awaiting container pickup',N'بانتظار استلام الحاوية','geekblue',7,0,1,0,1),
(2,4,1,0,2,43,'Storage',44,0,N'暂存中',N'In temporary storage',N'في التخزين المؤقت','purple',8,0,1,0,1),
(2,4,1,0,2,44,'Delivery',45,0,N'出派中',N'Out for delivery',N'قيد التوصيل','blue',9,0,1,0,1),
(2,4,1,0,2,45,'Signed',80,0,N'已签收',N'Delivery acknowledged',N'تم تأكيد الاستلام','green',10,0,1,0,1),
(1,0,1,0,2,8,'Completed',0,0,N'已完成',N'Completed',N'مكتمل','success',5,0,1,1,1),
(2,8,1,0,2,80,'Returned',0,0,N'已还柜',N'Container returned',N'تمت إعادة الحاوية','green',11,0,1,1,1),
(1,0,1,0,1,9,'Canceled',0,0,N'已取消',N'Canceled',N'ملغى','default',6,0,1,1,1),
(2,9,1,0,1,90,'Canceled',0,0,N'已取消',N'Canceled',N'ملغى','default',12,0,1,1,1);
INSERT LinkWinBase.dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT @area,textKey,code,zh,seq,0,1,N'管理员',GETUTCDATE() FROM @s;
INSERT LinkWinBase.dbo.tb_Basc_LangTextItem(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT t.Id,l.Id,CASE l.LangCode WHEN 'en' THEN s.en ELSE s.ar END,0,1,N'管理员',GETUTCDATE()
FROM @s s JOIN LinkWinBase.dbo.tb_Basc_LangText t ON t.AreaId=@area AND t.TextCode=s.textKey
JOIN LinkWinBase.dbo.tb_Basc_Language l ON l.LangCode IN ('en','ar') AND l.IsDeleted=0;
IF @@ROWCOUNT<>36 THROW 51002,'Incorrect translation count',1;
DECLARE @level int=1;
WHILE @level<=2
BEGIN
 INSERT dbo.tb_Base_Serv6Status(ParentId,ServKindId,ServTypeId,StatusLevel,ObjectType,Statusi,Statuss,NxStatusiY,NxStatusiN,
 NameLtId,NameLtCn,DisColor,SortIndex,CanCancel,IsVisibled,IsFinished,IsActived,IsDeleted,CreatorId,CreatorNic,CreateTime)
 SELECT ISNULL(p.Id,0),s.kind,s.subtype,s.lvl,s.obj,s.i,s.code,s.y,s.n,t.Id,s.zh,s.color,s.seq,s.cancel,s.visible,s.finished,s.active,0,1,N'管理员',GETUTCDATE()
 FROM @s s JOIN LinkWinBase.dbo.tb_Basc_LangText t ON t.AreaId=@area AND t.TextCode=s.textKey
 LEFT JOIN dbo.tb_Base_Serv6Status p ON p.StatusLevel=1 AND p.Statusi=s.parentValue
 WHERE s.lvl=@level ORDER BY s.seq;
 SET @level+=1;
END;
IF (SELECT COUNT(*) FROM dbo.tb_Base_Serv6Status)<>18 OR EXISTS(
 SELECT 1 FROM dbo.tb_Base_Serv6Status d CROSS APPLY(VALUES(d.NxStatusiY),(d.NxStatusiN)) a(target)
 WHERE (d.StatusLevel=2 AND d.ParentId=0) OR (a.target<>0 AND NOT EXISTS(
 SELECT 1 FROM dbo.tb_Base_Serv6Status e WHERE e.StatusLevel=d.StatusLevel AND e.Statusi=a.target)))
 THROW 51003,'Invalid status graph',1;
COMMIT;
SELECT d.StatusLevel,COUNT(DISTINCT d.Id) definitions,COUNT(i.Id) translations
FROM dbo.tb_Base_Serv6Status d JOIN LinkWinBase.dbo.tb_Basc_LangTextItem i ON i.LangTextId=d.NameLtId GROUP BY d.StatusLevel;
