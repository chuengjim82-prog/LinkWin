-- 在 CompanyPermissions / MasterDataPermissions / JobCrudRoles 后执行。
-- 仅初始化 BASE。已有整批配置时只检查绑定和路由，不补回管理员撤销的授权。
SET XACT_ABORT ON;
SET NOCOUNT ON;
IF DB_NAME()<>N'LinkWinBase' THROW 51700,'Expected LinkWinBase',1;
BEGIN TRY
BEGIN TRAN;
DECLARE @lock int,@now datetime=SYSUTCDATETIME(),@actor nvarchar(40)=N'BaseAdminPermissions',
    @app int=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BASE' AND IsDeleted=0),
    @area int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaType=3 AND AreaCode='Auth.CrudInfo' AND IsDeleted=0),
    @en int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='en' AND IsDeleted=0),
    @ar int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='ar' AND IsDeleted=0);
EXEC @lock=sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
IF @lock<0 OR @area IS NULL OR @app IS NULL OR @en IS NULL OR @ar IS NULL THROW 51701,'Missing application or languages, or busy',1;

-- 取菜单名称及翻译生成操作名称。开发管理由超级管理员策略独立控制。
DECLARE @pages TABLE(Code varchar(50) PRIMARY KEY,MenuId int,NameId int,Bound int);
INSERT @pages(Code) VALUES
('auth.users'),('auth.apps-infos'),('auth.apps-menus'),('auth.apps-users'),('auth.sessions'),
('auth.crud-infos'),('auth.crud-roles'),('auth.data-infos'),('auth.data-roles'),
('organization.departments'),('organization.employees'),('file.buckets'),('file.areas'),('file.files'),
('i18n.languages'),('i18n.texts'),('settings.codex'),('settings.options'),('settings.parameters'),
('logs.login'),('logs.access'),('logs.operation'),('logs.exception'),('logs.data-change');
UPDATE p SET MenuId=m.Id,NameId=m.NameLtId,Bound=ISNULL(m.CrudInfoId,0)
FROM @pages p JOIN dbo.tb_Auth_AppsMenu m WITH(UPDLOCK,HOLDLOCK) ON m.AppsId=@app AND m.IsDeleted=0 AND m.MenuCode=p.Code;
IF EXISTS(SELECT 1 FROM @pages WHERE MenuId IS NULL) THROW 51702,'Missing BASE menu',1;

DECLARE @routes TABLE(Module varchar(50),Op varchar(20),Verb varchar(8),Path varchar(255),PRIMARY KEY(Verb,Path));
DECLARE @resources TABLE(Module varchar(50),Root varchar(120),Detail bit);
INSERT @resources VALUES
('auth.users','/api/auth/user',1),
('auth.apps-infos','/api/auth/apps-info',1),
('auth.apps-menus','/api/auth/apps-menu',1),
('auth.crud-infos','/api/auth/crud-info',1),
('auth.crud-infos','/api/auth/crud-item',1),
('auth.crud-roles','/api/auth/crud-role',1),
('auth.data-infos','/api/auth/data-info',1),
('auth.data-roles','/api/auth/data-role',1),
('organization.departments','/api/auth/department',0),
('organization.employees','/api/auth/employee',0),
('file.buckets','/api/file/bucket',1),
('file.areas','/api/file/area',0),
('settings.codex','/api/basc/codex',1),
('settings.options','/api/basc/option-kind',1),
('settings.options','/api/basc/option-item',1),
('settings.parameters','/api/basc/parameter',1),
('i18n.texts','/api/basc/lang-item',0);

INSERT @routes
SELECT Module,Op,Verb,Root+Suffix FROM @resources
CROSS JOIN (VALUES('view','GET',''),('view','GET','/{id}'),('create','POST',''),
    ('edit','PUT','/{id}'),('delete','DELETE','/{id}')) v(Op,Verb,Suffix)
WHERE Detail=1 OR Op<>'view' OR Suffix='';
INSERT @routes SELECT Code,'view','GET','/api/logs/'+SUBSTRING(Code,6,45)+Suffix FROM @pages
CROSS JOIN (VALUES(''),('/{id}')) v(Suffix) WHERE Code LIKE 'logs.%';
INSERT @routes SELECT 'i18n.languages',Op,Verb,'/api/basc/'+Segment+Suffix
FROM (VALUES('language'),('lang-area')) s(Segment)
CROSS JOIN (VALUES('create','POST',''),('edit','PUT','/{id}'),('delete','DELETE','/{id}')) v(Op,Verb,Suffix);

INSERT @routes VALUES
('i18n.texts','view','GET','/api/basc/lang-item/health'),
('i18n.texts','edit','PUT','/api/basc/lang-item/missing'),
('auth.users','view','GET','/api/auth/user/app-options'),
('auth.users','inspect','GET','/api/auth/user/{id}/permissions'),
('auth.crud-infos','view','GET','/api/auth/crud-info/check'),
('settings.parameters','view','GET','/api/basc/parameter/value'),
('auth.apps-users','view','GET','/api/auth/app-access'),
('auth.apps-users','view','GET','/api/auth/app-access/{id}'),
('auth.apps-users','grant','PUT','/api/auth/app-access/{id}/users'),
('auth.apps-users','grant','PUT','/api/auth/app-access/{id}/users/{id}'),
('auth.sessions','view','GET','/api/auth/session'),
('auth.sessions','disconnect','DELETE','/api/auth/session/{id}'),
('auth.crud-roles','view','GET','/api/auth/crud-role/{id}/grants'),
('auth.crud-roles','grant','PUT','/api/auth/crud-role/{id}/grants'),
('auth.data-roles','view','GET','/api/auth/data-role/{id}/grants'),
('auth.data-roles','grant','POST','/api/auth/data-role/{id}/members'),
('auth.data-roles','grant','POST','/api/auth/data-role/{id}/rules'),
('auth.data-roles','grant','PUT','/api/auth/data-role/{id}/rules/batch'),
('auth.data-roles','grant','DELETE','/api/auth/data-role/{id}/{id}/{id}'),
('organization.employees','lookup','GET','/api/auth/organization'),
('i18n.languages','view','GET','/api/basc/language'),
('logs.login','dashboard','GET','/api/logs/dashboard'),
('file.buckets','lookup','GET','/api/file/bucket/list'),
('file.buckets','edit','PUT','/api/file/bucket/{id}/deactivate'),
('file.buckets','purge','DELETE','/api/file/bucket/{id}/purge'),
('file.files','view','GET','/api/file/form-file-vw'),
('file.files','view','GET','/api/file/form-file-vw/{id}'),
('file.files','view','GET','/api/file/file/{id}'),
('file.files','download','GET','/api/file/file/{id}/url'),
('file.files','download','GET','/api/file/file/{id}/content'),
('file.files','create','POST','/api/file/file/upload'),
('file.files','create','POST','/api/file/upload/initiate'),
('file.files','create','POST','/api/file/upload/chunk'),
('file.files','create','GET','/api/file/upload/{id}'),
('file.files','create','POST','/api/file/upload/complete'),
('file.files','create','POST','/api/file/upload/abort'),
('file.files','delete','POST','/api/file/file/{id}/delete');

DECLARE @actions TABLE(Op varchar(20) PRIMARY KEY,Seq int,Zh nvarchar(30),En nvarchar(40),Ar nvarchar(40));
INSERT @actions VALUES
('view',1,N'查询',N'View',N'عرض'),('create',2,N'新增',N'Create',N'إضافة'),
('edit',3,N'编辑',N'Edit',N'تعديل'),('delete',4,N'删除',N'Delete',N'حذف'),
('lookup',5,N'列表引用',N'Lookup',N'قائمة الاختيار'),('grant',6,N'授权维护',N'Manage grants',N'إدارة الصلاحيات'),
('inspect',7,N'权限诊断',N'Inspect permissions',N'فحص الصلاحيات'),('disconnect',8,N'强制下线',N'Disconnect',N'إنهاء الجلسة'),
('dashboard',9,N'日志看板',N'Log dashboard',N'لوحة السجلات'),('purge',10,N'彻底删除',N'Purge',N'حذف نهائي'),
('download',11,N'下载',N'Download',N'تنزيل');
DECLARE @defs TABLE(Code varchar(50) PRIMARY KEY,Module varchar(50),Op varchar(20),Seq int,
    Zh nvarchar(200),En nvarchar(200),Ar nvarchar(200),Func int);
INSERT @defs
SELECT p.Code+'.'+a.Op,p.Code,a.Op,a.Seq,CONCAT(t.DefaultVal,N' · ',a.Zh),
    CONCAT(COALESCE(e.LangTextVal,p.Code),N' · ',a.En),CONCAT(COALESCE(b.LangTextVal,p.Code),N' · ',a.Ar),f.Id
FROM @pages p JOIN (SELECT DISTINCT Module,Op FROM @routes) r ON p.Code=r.Module
JOIN @actions a ON a.Op=r.Op
JOIN dbo.tb_Basc_LangItem t ON t.Id=p.NameId AND t.IsDeleted=0
LEFT JOIN dbo.tb_Basc_LangText e ON e.LangItemId=t.Id AND e.LanguageId=@en AND e.IsDeleted=0
LEFT JOIN dbo.tb_Basc_LangText b ON b.LangItemId=t.Id AND b.LanguageId=@ar AND b.IsDeleted=0
LEFT JOIN dbo.tb_Auth_CrudInfo f WITH(UPDLOCK,HOLDLOCK) ON f.AppsId=@app AND f.IsDeleted=0 AND f.CrudCode=p.Code+'.'+a.Op;
IF EXISTS(SELECT Module,Op FROM @routes EXCEPT SELECT Module,Op FROM @defs)
    THROW 51703,'Missing menu name or action',1;
DECLARE @roles TABLE(Code varchar(50) PRIMARY KEY,Id int);
INSERT @roles(Code) VALUES('system.admin'),('account.admin'),('permission.admin'),('organization.admin'),('audit.viewer');
UPDATE j SET Id=r.Id FROM @roles j JOIN dbo.tb_Auth_CrudRole r WITH(UPDLOCK,HOLDLOCK)
ON r.AppsId=@app AND r.RoleCode=j.Code AND r.IsDeleted=0 AND r.IsActived=1;
DECLARE @new int=0,@grants int=0;
IF NOT EXISTS(SELECT 1 FROM @defs WHERE Func IS NOT NULL)
BEGIN
    IF EXISTS(SELECT 1 FROM @pages WHERE Bound<>0) OR EXISTS(SELECT 1 FROM @roles WHERE Id IS NULL)
        THROW 51704,'Existing menu bindings or missing job roles',1;
    IF EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudRoleUser u WITH(UPDLOCK,HOLDLOCK) JOIN @roles r ON u.CrudRoleId=r.Id WHERE u.IsDeleted=0)
        THROW 51705,'Review assigned users before expanding these roles',1;
    IF EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudInfo f JOIN @defs d ON d.Code=f.CrudCode WHERE f.AppsId=@app)
        THROW 51706,'Retired permission exists',1;

    DECLARE @code varchar(50),@parent int,@text int,@id int,@sort int,@zh nvarchar(200),@english nvarchar(200),@arabic nvarchar(200);
    WHILE EXISTS(SELECT 1 FROM @defs WHERE Func IS NULL)
    BEGIN
        SELECT TOP(1) @code=d.Code,@sort=d.Seq,@zh=d.Zh,@english=d.En,@arabic=d.Ar,
            @parent=IIF(d.Seq=1,0,p.Func)
        FROM @defs d JOIN @defs p ON p.Code=d.Module+'.view' WHERE d.Func IS NULL ORDER BY d.Module,d.Seq;
        INSERT dbo.tb_Basc_LangItem(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
        VALUES(@area,CONCAT('Pending.',NEWID()),@code,@zh,@sort,0,0,@actor,@now);
        SET @text=SCOPE_IDENTITY();
        INSERT dbo.tb_Auth_CrudInfo(AppsId,ParentId,NameLtId,CrudCode,CrudType,DataInfoId,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
        VALUES(@app,@parent,@text,@code,IIF(@sort=1,2,3),0,@sort,0,0,@actor,@now);
        SET @id=SCOPE_IDENTITY();
        UPDATE dbo.tb_Basc_LangItem SET TextCode=CONCAT('Name.',@id) WHERE Id=@text;
        INSERT dbo.tb_Basc_LangText(LangItemId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
        VALUES(@text,@en,@english,0,0,@actor,@now),(@text,@ar,@arabic,0,0,@actor,@now);
        UPDATE @defs SET Func=@id WHERE Code=@code;
        SET @new+=1;
    END;
    INSERT dbo.tb_Auth_CrudItem(CrudInfoId,ParentId,Method,[Action],ApiPath,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT d.Func,0,r.Verb,IIF(d.Op='view','query',d.Op),r.Path,0,0,@actor,@now
    FROM @routes r JOIN @defs d ON d.Code=r.Module+'.'+r.Op;
    UPDATE m SET CrudInfoId=d.Func,AllowAny=0,UpdaterId=0,UpdaterNic=@actor,UpdateTime=@now
    FROM dbo.tb_Auth_AppsMenu m JOIN @pages p ON m.Id=p.MenuId JOIN @defs d ON d.Code=p.Code+'.view';
    IF @@ROWCOUNT<>24 THROW 51707,'Unexpected menu count',1;

    -- 涉及应用凭据的写操作仍要求超级管理员。应用授权仅在本人负责的应用内生效。
    INSERT dbo.tb_Auth_CrudRoleCrud(CrudRoleId,CrudInfoId,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT j.Id,d.Func,0,0,@actor,@now FROM @roles j CROSS JOIN @defs d
    WHERE (j.Code='system.admin' AND (d.Module<>'auth.apps-infos' OR d.Op='view'))
       OR (j.Code='account.admin' AND (d.Module IN ('auth.users','auth.apps-users','auth.sessions')
            OR d.Code IN ('auth.apps-infos.view','organization.employees.lookup')))
       OR (j.Code='permission.admin' AND (d.Module IN ('auth.crud-roles','auth.data-roles')
            OR d.Code IN ('auth.crud-infos.view','auth.data-infos.view','auth.apps-infos.view','auth.users.view','auth.users.inspect',
                         'organization.employees.lookup','auth.apps-menus.view')))
       OR (j.Code='organization.admin' AND d.Module LIKE 'organization.%')
       OR (j.Code='audit.viewer' AND d.Module LIKE 'logs.%');
    SET @grants=@@ROWCOUNT;
END;
IF EXISTS(SELECT 1 FROM @defs WHERE Func IS NULL)
    OR EXISTS(SELECT 1 FROM @pages p JOIN dbo.tb_Auth_AppsMenu m ON m.Id=p.MenuId
        JOIN @defs d ON d.Code=p.Code+'.view' WHERE ISNULL(m.CrudInfoId,0)<>d.Func OR m.AllowAny<>0)
    OR EXISTS(SELECT 1 FROM @routes r JOIN @defs d ON d.Code=r.Module+'.'+r.Op
        WHERE (SELECT COUNT(*) FROM dbo.tb_Auth_CrudItem i JOIN dbo.tb_Auth_CrudInfo f ON i.CrudInfoId=f.Id AND f.AppsId=@app AND f.IsDeleted=0
            WHERE i.Method=r.Verb AND i.ApiPath=r.Path AND i.IsDeleted=0)<>1
        OR NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudItem i WHERE i.CrudInfoId=d.Func AND i.Method=r.Verb
            AND i.ApiPath=r.Path AND i.IsDeleted=0 AND i.[Action]=IIF(d.Op='view','query',d.Op)))
    THROW 51708,'Partial or conflicting BASE configuration',1;
COMMIT;
SELECT @new NewFeatures,(SELECT COUNT(*) FROM @routes) VerifiedRoutes,@grants NewGrants;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
