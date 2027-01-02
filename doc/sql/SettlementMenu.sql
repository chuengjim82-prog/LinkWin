SET XACT_ABORT ON;
SET NOCOUNT ON;
IF DB_NAME()<>'LinkWinBase' THROW 51000,'Expected LinkWinBase',1;
BEGIN TRAN;
-- 已安装的菜单使用 SalesReceivableName.sql 和 PurchasePayableName.sql 原位升级。
EXEC dbo.usp_LinkWinSeedMenu 'BZSS','bzss.customers','bzss.receivable',N'销售应收确认',N'Sales Receivables Confirmation',N'تأكيد مستحقات المبيعات','AccountBookOutlined','/finsxs/receivable',NULL,0;
EXEC dbo.usp_LinkWinSeedMenu 'BZSS','bzss.suppliers','bzss.payable',N'采购应付确认',N'Purchase Payables Confirmation',N'تأكيد مستحقات المشتريات','AccountBookOutlined','/finscg/payable',NULL,0;
DECLARE @app int=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BZSS' AND IsDeleted=0),
 @area int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaType=3 AND AreaCode='Auth.CrudInfo' AND IsDeleted=0),
 @en int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='en' AND IsDeleted=0),
 @ar int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='ar' AND IsDeleted=0),
 @now datetime=SYSUTCDATETIME(),@actor varchar(30)='SettlementMenu',
 @module varchar(32),@path varchar(128),@op varchar(16),@sort int,@code varchar(64),
 @zh nvarchar(150),@english nvarchar(150),@arabic nvarchar(150),@id int,@parent int,@text int;
DECLARE ops CURSOR LOCAL FAST_FORWARD FOR
 SELECT p.module,'/api/'+p.route+'/'+a.op,a.op,a.seq,N'BZSS · '+a.zh+p.zh,a.en+' '+p.en,a.ar+' '+p.ar
 FROM (VALUES('receivable','finsxs/receivable',N'销售应收确认',N'sales receivables',N'مستحقات المبيعات'),
 ('payable','finscg/payable',N'采购应付确认',N'purchase payables',N'مستحقات المشتريات'))p(module,route,zh,en,ar)
 CROSS JOIN (VALUES(1,'view',N'查看',N'View',N'عرض'),(2,'edit',N'经办',N'Edit',N'تحرير'),
 (3,'approve',N'审批',N'Approve',N'اعتماد'),(4,'configure',N'配置计费与报价审核·',N'Configure pricing for',N'إعداد تسعير'))a(seq,op,zh,en,ar)
 ORDER BY p.module,a.seq;
OPEN ops;
FETCH NEXT FROM ops INTO @module,@path,@op,@sort,@zh,@english,@arabic;
WHILE @@FETCH_STATUS=0
BEGIN
 SET @code=@module+'.'+@op;
 SET @id=(SELECT Id FROM dbo.tb_Auth_CrudInfo WHERE AppsId=@app AND CrudCode=@code AND IsDeleted=0);
 IF @id IS NULL
 BEGIN
  INSERT dbo.tb_Basc_LangItem(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
  VALUES(@area,CONCAT('Pending.',NEWID()),@code,@zh,@sort,0,0,@actor,@now);
  SET @text=SCOPE_IDENTITY();
  INSERT dbo.tb_Auth_CrudInfo(AppsId,ParentId,NameLtId,NameLtCn,CrudCode,CrudType,DataInfoId,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
  VALUES(@app,IIF(@sort=1,0,@parent),@text,@zh,@code,IIF(@sort=1,2,3),0,@sort,0,0,@actor,@now);
  SET @id=SCOPE_IDENTITY();
  UPDATE dbo.tb_Basc_LangItem SET TextCode=CONCAT('Name.',@id) WHERE Id=@text;
  INSERT dbo.tb_Basc_LangText(LangItemId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
  VALUES(@text,@en,@english,0,0,@actor,@now),(@text,@ar,@arabic,0,0,@actor,@now);
  INSERT dbo.tb_Auth_CrudItem(CrudInfoId,ParentId,Method,[Action],ApiPath,IsDeleted,CreatorId,CreatorNic,CreateTime)
  VALUES(@id,0,'POST',IIF(@op='view','query',@op),@path,0,0,@actor,@now);
 END;
 IF NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudItem WHERE CrudInfoId=@id AND Method='POST' AND ApiPath=@path AND IsDeleted=0)
 THROW 51001,'Unexpected permission binding',1;
 IF @sort=1
 BEGIN
  SET @parent=@id;
  UPDATE dbo.tb_Auth_AppsMenu SET CrudInfoId=@id WHERE AppsId=@app AND MenuCode='bzss.'+@module AND IsDeleted=0 AND ISNULL(CrudInfoId,0)=0;
  IF NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_AppsMenu WHERE AppsId=@app AND MenuCode='bzss.'+@module AND IsDeleted=0 AND CrudInfoId=@id)
  THROW 51002,'Unexpected menu binding',1;
 END;
 FETCH NEXT FROM ops INTO @module,@path,@op,@sort,@zh,@english,@arabic;
END;
CLOSE ops;
DEALLOCATE ops;
COMMIT;
