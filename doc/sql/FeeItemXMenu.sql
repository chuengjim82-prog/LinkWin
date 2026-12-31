-- 菜单初始化依赖 MenuSeed.sql。保留已维护的名称、译文和权限。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME()<>N'LinkWinBase' THROW 51000,'Expected LinkWinBase',1;
BEGIN TRAN;
IF OBJECT_ID('dbo.usp_LinkWinSeedMenu','P') IS NULL THROW 51110,'Install MenuSeed.sql first',1;
EXEC dbo.usp_LinkWinSeedMenu 'BZSS','bzss.serv','bzss.fee-item-x',
    N'业务收支定义',N'Business Income and Expense Definitions',N'تعريفات الإيرادات والمصروفات التشغيلية',
    'AccountBookOutlined','/finis/fee-item-x',60,0;

-- 仅替换原有的菜单和操作默认名称，保留单独维护的译文。
DECLARE @app int=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BZSS' AND IsDeleted=0),
    @now datetime=GETUTCDATE(),@nic varchar(50)='FeeItemXMenu';
DECLARE @names TABLE(Id int PRIMARY KEY,oldZh nvarchar(100),newZh nvarchar(100),
    oldEn nvarchar(150),newEn nvarchar(150),oldAr nvarchar(150),newAr nvarchar(150));
INSERT @names
SELECT m.NameLtId,N'业务收支项目',N'业务收支定义',
    N'Business Income and Expense Items',N'Business Income and Expense Definitions',
    N'بنود الإيرادات والمصروفات التشغيلية',N'تعريفات الإيرادات والمصروفات التشغيلية'
FROM dbo.tb_Auth_AppsMenu m JOIN dbo.tb_Basc_LangText t ON m.NameLtId=t.Id AND t.IsDeleted=0
JOIN dbo.tb_Basc_LangArea a ON a.Id=t.AreaId AND a.AreaCode='Auth.AppsMenu' AND a.IsDeleted=0
WHERE m.AppsId=@app AND m.MenuCode='bzss.fee-item-x' AND m.RoutePath='/finis/fee-item-x' AND m.IsDeleted=0;
IF @@ROWCOUNT<>1 THROW 51111,'Missing business income and expense menu',1;
INSERT @names
SELECT c.NameLtId,N'BZSS · '+v.zh+N'业务收支项目',N'BZSS · '+v.zh+N'业务收支定义',
    N'BZSS · '+v.en+N' Business income and expense items',N'BZSS · '+v.en+N' Business income and expense definitions',
    N'BZSS · '+v.ar+N' بنود الإيرادات والمصروفات',N'BZSS · '+v.ar+N' تعريفات الإيرادات والمصروفات التشغيلية'
FROM (VALUES('view',N'查询',N'View',N'عرض'),('create',N'新增',N'Create',N'إضافة'),
    ('edit',N'编辑',N'Edit',N'تعديل'),('delete',N'删除',N'Delete',N'حذف')) v(op,zh,en,ar)
JOIN dbo.tb_Auth_CrudInfo c ON c.AppsId=@app AND c.CrudCode='fee-link.'+v.op AND c.IsDeleted=0
JOIN dbo.tb_Basc_LangText t ON c.NameLtId=t.Id AND t.IsDeleted=0
JOIN dbo.tb_Basc_LangArea a ON a.Id=t.AreaId AND a.AreaCode='Auth.CrudInfo' AND a.IsDeleted=0;
UPDATE t SET DefaultVal=n.newZh,UpdaterId=0,UpdaterNic=@nic,UpdateTime=@now
FROM dbo.tb_Basc_LangText t JOIN @names n ON n.Id=t.Id
WHERE t.IsDeleted=0 AND t.DefaultVal=n.oldZh;
UPDATE i SET LangTextVal=CASE l.LangCode WHEN 'en' THEN n.newEn ELSE n.newAr END,
    UpdaterId=0,UpdaterNic=@nic,UpdateTime=@now
FROM dbo.tb_Basc_LangTextItem i JOIN @names n ON n.Id=i.LangTextId
JOIN dbo.tb_Basc_LangText t ON t.Id=n.Id AND t.DefaultVal=n.newZh AND t.IsDeleted=0
JOIN dbo.tb_Basc_Language l ON l.Id=i.LanguageId AND l.IsDeleted=0
WHERE i.IsDeleted=0 AND ((l.LangCode='en' AND i.LangTextVal IN
    (n.oldEn,REPLACE(n.oldEn,N'Business income and expense items',N'Business fee items')))
    OR (l.LangCode='ar' AND i.LangTextVal=n.oldAr));
COMMIT;
