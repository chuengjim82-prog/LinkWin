-- 在 LinkWinBzss 手工执行。只补缺失数据，重跑保留已有名称、排序、可见性和关联。
-- 历史迁移脚本，仅适用旧关联表架构，当前状态定义请使用 SeedSeaOrderStatuses.sql。
IF COL_LENGTH('dbo.tb_Base_Serv5Status','ServItemId') IS NOT NULL THROW 51009,'Legacy migration only',1;
SET XACT_ABORT ON;
SET NOCOUNT ON;
IF DB_NAME()<>N'LinkWinBzss' THROW 51000,'Expected LinkWinBzss',1;
BEGIN TRY
  BEGIN TRAN;
  DECLARE @lock int;
  EXEC @lock=LinkWinBase.sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',
      @LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
  IF @lock<0 THROW 51001,'Language configuration busy',1;
  DECLARE @app int=(SELECT Id FROM LinkWinBase.dbo.tb_Auth_AppsInfo WHERE AppsCode='BZSS' AND IsDeleted=0),
      @creator int,@nick varchar(50),@now datetime=SYSUTCDATETIME(),
      @en int=(SELECT Id FROM LinkWinBase.dbo.tb_Basc_Language WHERE LangCode='en' AND IsDeleted=0 AND IsActived=1),
      @ar int=(SELECT Id FROM LinkWinBase.dbo.tb_Basc_Language WHERE LangCode='ar' AND IsDeleted=0 AND IsActived=1),
      @hy int=(SELECT Id FROM dbo.tb_Base_Serv1Kind WHERE Code='HY' AND IsDeleted=0 AND IsActived=1);
  DECLARE @box int=(SELECT Id FROM dbo.tb_Base_Serv2Type WHERE Code='JZX' AND ServKindId=@hy AND IsDeleted=0 AND IsActived=1),
      @cg int=(SELECT Id FROM dbo.tb_Base_Serv4Item WHERE Code='HYCG' AND ServKindId=@hy AND IsDeleted=0 AND IsActived=1),
      @ps int=(SELECT Id FROM dbo.tb_Base_Serv4Item WHERE Code='HYPS' AND ServKindId=@hy AND IsDeleted=0 AND IsActived=1);
  SELECT TOP 1 @creator=Id,@nick=NickName FROM LinkWinBase.dbo.tb_Auth_User WHERE IsAdmin=1 AND IsDeleted=0 AND IsActived=1 ORDER BY Id;
  IF @app IS NULL OR @nick IS NULL OR @en IS NULL OR @ar IS NULL OR @box IS NULL OR @cg IS NULL OR @ps IS NULL
      THROW 51002,'Missing app, language, administrator or sea service',1;
  DECLARE @area int=(SELECT Id FROM LinkWinBase.dbo.tb_Basc_LangArea WHERE AppsId=@app AND AreaCode='Base.Serv5Status' AND IsDeleted=0);
  IF @area IS NULL
  BEGIN
    INSERT LinkWinBase.dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    VALUES(@app,0,3,'Base.Serv5Status',N'业务状态定义',0,0,@creator,@nick,@now);
    SET @area=SCOPE_IDENTITY();
  END;
  IF NOT EXISTS(SELECT 1 FROM LinkWinBase.dbo.tb_Basc_LangArea WHERE Id=@area AND AreaType=3)
      THROW 51003,'Expected data language area',1;

  DECLARE @s TABLE(L tinyint,O int,N int,Code varchar(50) PRIMARY KEY,Zh nvarchar(100),En nvarchar(100),Ar nvarchar(100),
      Color varchar(50),Idx tinyint,Visible bit,Finished bit,CG bit,PS bit);
  INSERT @s VALUES
    (1,1,10,'Mgmt.PendingConfirmation',N'待确认',N'Awaiting confirmation',N'بانتظار التأكيد','orange',10,1,0,0,0),
    (1,1,20,'Mgmt.PendingApproval',N'待审核',N'Awaiting review',N'بانتظار المراجعة','gold',20,1,0,0,0),
    (1,1,30,'Mgmt.Confirmed',N'执行中',N'In progress',N'قيد التنفيذ','blue',30,1,0,0,0),
    (1,1,90,'Mgmt.Completed',N'已完成',N'Completed',N'مكتمل','green',40,1,1,0,0),
    (1,1,99,'Mgmt.Cancelled',N'已退回',N'Sent back',N'تمت الإعادة للتعديل','default',50,1,1,0,0),
    (2,1,0,'Sea.PendingConfirmation',N'待确认',N'Awaiting confirmation',N'بانتظار التأكيد','orange',10,1,0,1,1),
    (2,1,10,'Sea.Review',N'待审核',N'Awaiting review',N'بانتظار المراجعة','gold',20,1,0,1,1),
    (2,1,20,'Sea.Declare',N'待申报',N'Awaiting declaration',N'بانتظار تقديم البيان','gold',30,1,0,1,0),
    (2,1,30,'Sea.Clearing',N'清关中',N'Clearing customs',N'قيد التخليص الجمركي','cyan',40,1,0,1,0),
    (2,2,20,'Box.Inspect',N'查验中',N'Under inspection',N'قيد المعاينة','orange',50,1,0,1,0),
    (2,2,30,'Box.PendingPickup',N'待提柜',N'Awaiting pickup',N'بانتظار استلام الحاوية','blue',60,1,0,1,1),
    (2,2,55,'Box.Storage',N'暂存中',N'In temporary storage',N'قيد التخزين المؤقت','purple',70,1,0,0,1),
    (2,2,60,'Box.Deliver',N'出派中',N'Out for delivery',N'قيد التوصيل','cyan',80,1,0,0,1),
    (2,1,90,'Sea.Closed',N'已完成',N'Completed',N'مكتمل','green',90,1,1,1,1),
    (2,2,70,'Box.Signed',N'已签收',N'Signed for',N'تم التوقيع بالاستلام','green',100,1,1,0,1),
    (2,2,90,'Box.Returned',N'已还柜',N'Container returned',N'تمت إعادة الحاوية','green',110,1,1,0,1),
    (2,1,99,'Sea.Cancelled',N'已退回',N'Sent back',N'تمت الإعادة للتعديل','default',120,1,1,1,1);
  -- 仅用于从旧版 26 条状态迁移一次。常规初始化不删除任何记录。
  DECLARE @replaceLegacy bit=0;
  IF @replaceLegacy=1
  BEGIN
    DECLARE @old TABLE(Id int PRIMARY KEY,TextId int UNIQUE);
    INSERT @old
    SELECT d.Id,t.Id FROM dbo.tb_Base_Serv5Status d WITH(UPDLOCK,HOLDLOCK)
    JOIN LinkWinBase.dbo.tb_Basc_LangText t ON t.Id=d.NameLtId AND t.AreaId=@area AND t.TextCode=d.Statuss
    WHERE d.StatusLevel IN (1,2) AND (d.ServKindId IS NULL OR d.ServKindId=@hy)
      AND d.Statuss IN ('Mgmt.PendingConfirmation','Mgmt.PendingApproval','Mgmt.Confirmed','Mgmt.Rejected','Mgmt.Completed','Mgmt.Cancelled','Sea.PreAlert','Sea.Review','Sea.Declare','Sea.Clearing','Sea.External','Sea.Split','Sea.Closed','Box.Inactive','Box.Pending','Box.Inspect','Box.Hold','Box.Release','Box.Instruct','Box.Booked','Box.Storage','Box.Deliver','Box.ReturnDue','Box.PortReturn','Box.Done','Mgmt.Draft');
    IF @@ROWCOUNT<>26 OR EXISTS(SELECT 1 FROM dbo.tb_Base_Serv5Status WHERE NameLtId IN (SELECT TextId FROM @old) AND Id NOT IN (SELECT Id FROM @old))
        THROW 51005,'Unexpected legacy status set',1;
    IF EXISTS(SELECT 1 FROM dbo.tb_Base_Serv4ItemStatus WHERE ServStatusId IN (SELECT Id FROM @old) AND ServItemId NOT IN (@cg,@ps))
        THROW 51006,'Unexpected service links',1;
    DELETE a FROM dbo.tb_Base_Serv4ItemStatus a JOIN @old x ON x.Id=a.ServStatusId;
    DELETE d FROM dbo.tb_Base_Serv5Status d JOIN @old x ON x.Id=d.Id;
    DELETE i FROM LinkWinBase.dbo.tb_Basc_LangTextItem i JOIN @old x ON x.TextId=i.LangTextId;
    DELETE t FROM LinkWinBase.dbo.tb_Basc_LangText t JOIN @old x ON x.TextId=t.Id;
  END;
  INSERT LinkWinBase.dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
  SELECT @area,Code,Code,Zh,Idx,0,@creator,@nick,@now FROM @s s WHERE NOT EXISTS
      (SELECT 1 FROM LinkWinBase.dbo.tb_Basc_LangText WHERE AreaId=@area AND TextCode=s.Code AND IsDeleted=0);
  DECLARE @texts int=@@ROWCOUNT;
  INSERT LinkWinBase.dbo.tb_Basc_LangTextItem(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
  SELECT t.Id,v.Lang,v.Val,0,@creator,@nick,@now FROM @s s
  JOIN LinkWinBase.dbo.tb_Basc_LangText t ON t.AreaId=@area AND t.TextCode=s.Code AND t.IsDeleted=0
  CROSS APPLY (VALUES(@en,s.En),(@ar,s.Ar)) v(Lang,Val)
  WHERE NOT EXISTS(SELECT 1 FROM LinkWinBase.dbo.tb_Basc_LangTextItem WHERE LangTextId=t.Id AND LanguageId=v.Lang AND IsDeleted=0);
  DECLARE @translations int=@@ROWCOUNT;

  INSERT dbo.tb_Base_Serv5Status(ServKindId,ServTypeId,StatusLevel,ObjectType,Statusi,Statuss,NameLtId,DisColor,SortIndex,
      IsVisibled,IsFinished,IsActived,IsDeleted,CreatorId,CreatorNic,CreateTime)
  SELECT CASE WHEN L=2 THEN @hy END,CASE WHEN O=2 THEN @box END,L,O,N,Code,t.Id,Color,Idx,Visible,Finished,1,0,@creator,@nick,@now
  FROM @s s JOIN LinkWinBase.dbo.tb_Basc_LangText t ON t.AreaId=@area AND t.TextCode=s.Code AND t.IsDeleted=0
  WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Base_Serv5Status WITH(UPDLOCK,HOLDLOCK) WHERE Statuss=s.Code AND IsDeleted=0);
  DECLARE @defs int=@@ROWCOUNT;
  DECLARE @ids TABLE(Code varchar(50) PRIMARY KEY,Id int);
  INSERT @ids SELECT s.Code,d.Id FROM @s s JOIN dbo.tb_Base_Serv5Status d ON d.Statuss=s.Code AND d.IsDeleted=0
  JOIN LinkWinBase.dbo.tb_Basc_LangText t ON t.Id=d.NameLtId AND t.TextCode=s.Code AND t.AreaId=@area AND t.IsDeleted=0
  WHERE d.StatusLevel=s.L AND d.ObjectType=s.O AND d.Statusi=s.N
    AND ((s.L=1 AND d.ServKindId IS NULL) OR (s.L=2 AND d.ServKindId=@hy))
    AND ((s.O=1 AND d.ServTypeId IS NULL) OR (s.O=2 AND d.ServTypeId=@box));
  IF (SELECT COUNT(*) FROM @ids)<>(SELECT COUNT(*) FROM @s) THROW 51004,'Conflicting status definition',1;
  INSERT dbo.tb_Base_Serv4ItemStatus(ServItemId,ServStatusId,IsDeleted,CreatorId,CreatorNic,CreateTime)
  SELECT v.ItemId,d.Id,0,@creator,@nick,@now FROM @s s JOIN @ids d ON s.Code=d.Code
  CROSS APPLY (VALUES(@cg,s.CG),(@ps,s.PS)) v(ItemId,Needed)
  WHERE v.Needed=1 AND NOT EXISTS(SELECT 1 FROM dbo.tb_Base_Serv4ItemStatus WITH(UPDLOCK,HOLDLOCK)
      WHERE ServItemId=v.ItemId AND ServStatusId=d.Id AND IsDeleted=0);
  DECLARE @links int=@@ROWCOUNT;
  IF @replaceLegacy=1 AND (@defs<>17 OR @texts<>17 OR @translations<>34 OR @links<>17)
      THROW 51007,'Incomplete replacement',1;
  COMMIT;
  SELECT @defs AS NewDefinitions,@links AS NewLinks,@texts AS NewTexts,@translations AS NewTranslations;
END TRY
BEGIN CATCH
  IF @@TRANCOUNT>0 ROLLBACK;
  THROW;
END CATCH;
