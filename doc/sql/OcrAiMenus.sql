-- LinkWinBase。仅注册菜单和权限定义，按现有授权流程分配角色。
SET XACT_ABORT ON;
SET NOCOUNT ON;
IF DB_NAME()<>N'LinkWinBase' THROW 51700,'Expected LinkWinBase',1;
BEGIN TRY
BEGIN TRAN;
DECLARE @lock int,@now datetime=SYSUTCDATETIME(),@actor nvarchar(40)=N'OcrAiMenus',
    @app int=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BASE' AND IsDeleted=0),
    @area int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaType=3 AND AreaCode='Auth.CrudInfo' AND IsDeleted=0),
    @en int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='en' AND IsDeleted=0),
    @ar int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='ar' AND IsDeleted=0);
EXEC @lock=sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
IF @lock<0 OR @area IS NULL OR @app IS NULL OR @en IS NULL OR @ar IS NULL THROW 51701,'Missing application or languages, or busy',1;


EXEC dbo.usp_LinkWinSeedMenu 'BASE',NULL,'ocrai',N'AI 管理',N'AI management',N'إدارة الذكاء الاصطناعي','RobotOutlined',NULL,35,0;
EXEC dbo.usp_LinkWinSeedMenu 'BASE','ocrai','ocrai.ai-model',N'AI 模型管理',N'AI models',N'نماذج الذكاء الاصطناعي','RobotOutlined','/ocrai/ai-model',10,0;
EXEC dbo.usp_LinkWinSeedMenu 'BASE','ocrai','ocrai.ai-model-price',N'AI模型价格',N'AI model pricing',N'أسعار نماذج الذكاء الاصطناعي','TagsOutlined','/ocrai/ai-model-price',20,0;
EXEC dbo.usp_LinkWinSeedMenu 'BASE','ocrai','ocrai.recognition',N'AI识别记录',N'AI recognition history',N'سجل التعرف بالذكاء الاصطناعي','FileSearchOutlined','/ocrai/recognition',30,0;
EXEC dbo.usp_LinkWinSeedMenu 'BASE','ocrai','ocrai.ai-usage',N'AI 费用统计',N'AI costs',N'تكاليف الذكاء الاصطناعي','BarChartOutlined','/ocrai/ai-usage',40,0;
EXEC dbo.usp_LinkWinSeedMenu 'BASE','ocrai','ocrai.profile',N'识别方案管理',N'Recognition profiles',N'ملفات التعرف','FileSearchOutlined','/ocrai/profile',25,0;
EXEC dbo.usp_LinkWinSeedMenu 'BASE','ocrai','ocrai.ai-provider',N'AI 服务商',N'AI providers',N'مزودو الذكاء الاصطناعي','CloudOutlined','/ocrai/ai-provider',5,0;
DECLARE @pages TABLE(Code varchar(50) PRIMARY KEY,MenuId int,NameId int,Bound int);
INSERT @pages(Code) VALUES ('ocrai.ai-provider'),('ocrai.profile'),('ocrai.ai-model'),('ocrai.ai-model-price'),('ocrai.recognition'),('ocrai.ai-usage');
UPDATE p SET MenuId=m.Id,NameId=m.NameLtId,Bound=ISNULL(m.CrudInfoId,0)
FROM @pages p JOIN dbo.tb_Auth_AppsMenu m WITH(UPDLOCK,HOLDLOCK) ON m.AppsId=@app AND m.IsDeleted=0 AND m.MenuCode=p.Code;
IF EXISTS(SELECT 1 FROM @pages WHERE MenuId IS NULL) THROW 51702,'Missing BASE menu',1;

DECLARE @routes TABLE(Module varchar(50),Op varchar(20),Verb varchar(8),Path varchar(255),PRIMARY KEY(Verb,Path));

INSERT @routes VALUES
('ocrai.ai-provider','view','GET','/api/ocrai/ai-provider'),
('ocrai.ai-provider','create','POST','/api/ocrai/ai-provider'),
('ocrai.ai-provider','edit','PUT','/api/ocrai/ai-provider/{id}'),
('ocrai.ai-provider','edit','POST','/api/ocrai/ai-provider/{id}/test'),
('ocrai.profile','view','GET','/api/ocrai/profile'),
('ocrai.profile','view','GET','/api/ocrai/profile/models'),
('ocrai.profile','create','POST','/api/ocrai/profile'),
('ocrai.profile','edit','PUT','/api/ocrai/profile/{id}'),
('ocrai.ai-model','view','GET','/api/ocrai/ai-model'),
('ocrai.ai-model','create','POST','/api/ocrai/ai-model'),
('ocrai.ai-model','edit','PUT','/api/ocrai/ai-model/{id}'),
('ocrai.ai-model','view','GET','/api/ocrai/ai-model/providers'),
('ocrai.ai-model-price','view','GET','/api/ocrai/ai-model-price'),
('ocrai.ai-model-price','create','POST','/api/ocrai/ai-model-price'),
('ocrai.ai-model-price','edit','PUT','/api/ocrai/ai-model-price/{id}'),
('ocrai.ai-model-price','view','GET','/api/ocrai/ai-model-price/models'),
('ocrai.ai-model-price','delete','DELETE','/api/ocrai/ai-model-price/{id}'),
('ocrai.recognition','view','GET','/api/ocrai/recognition'),
('ocrai.recognition','view','GET','/api/ocrai/recognition/{id}'),
('ocrai.ai-usage','view','GET','/api/ocrai/ai-usage'),
('ocrai.ai-usage','view','GET','/api/ocrai/ai-usage/summary');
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
JOIN dbo.tb_Basc_LangText t ON t.Id=p.NameId AND t.IsDeleted=0
LEFT JOIN dbo.tb_Basc_LangTextItem e ON e.LangTextId=t.Id AND e.LanguageId=@en AND e.IsDeleted=0
LEFT JOIN dbo.tb_Basc_LangTextItem b ON b.LangTextId=t.Id AND b.LanguageId=@ar AND b.IsDeleted=0
LEFT JOIN dbo.tb_Auth_CrudInfo f WITH(UPDLOCK,HOLDLOCK) ON f.AppsId=@app AND f.IsDeleted=0 AND f.CrudCode=p.Code+'.'+a.Op;
IF EXISTS(SELECT Module,Op FROM @routes EXCEPT SELECT Module,Op FROM @defs)
    THROW 51703,'Missing menu name or action',1;

IF EXISTS(SELECT 1 FROM @defs WHERE Func IS NULL)
BEGIN
    IF EXISTS(SELECT 1 FROM @pages p JOIN @defs d ON d.Code=p.Code+'.view' WHERE Bound<>0 AND (d.Func IS NULL OR Bound<>d.Func)) THROW 51704,'Existing menu binding',1;
    IF EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudItem i JOIN @routes r ON i.Method=r.Verb AND i.ApiPath=r.Path
        JOIN dbo.tb_Auth_CrudInfo f ON f.Id=i.CrudInfoId AND f.AppsId=@app WHERE i.IsDeleted=0 AND f.IsDeleted=0 AND f.CrudCode<>r.Module+'.'+r.Op)
        THROW 51705,'Existing route binding',1;
    DECLARE @code varchar(50),@parent int,@text int,@id int,@sort int,@zh nvarchar(200),@english nvarchar(200),@arabic nvarchar(200);
    WHILE EXISTS(SELECT 1 FROM @defs WHERE Func IS NULL)
    BEGIN
        SELECT TOP(1) @code=d.Code,@sort=d.Seq,@zh=d.Zh,@english=d.En,@arabic=d.Ar,
            @parent=IIF(d.Seq=1,0,p.Func)
        FROM @defs d JOIN @defs p ON p.Code=d.Module+'.view' WHERE d.Func IS NULL ORDER BY d.Module,d.Seq;
        INSERT dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
        VALUES(@area,CONCAT('Pending.',NEWID()),@code,@zh,@sort,0,0,@actor,@now);
        SET @text=SCOPE_IDENTITY();
        INSERT dbo.tb_Auth_CrudInfo(AppsId,ParentId,NameLtId,CrudCode,CrudType,DataInfoId,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
        VALUES(@app,@parent,@text,@code,IIF(@sort=1,2,3),0,@sort,0,0,@actor,@now);
        SET @id=SCOPE_IDENTITY();
        UPDATE dbo.tb_Basc_LangText SET TextCode=CONCAT('Name.',@id) WHERE Id=@text;
        INSERT dbo.tb_Basc_LangTextItem(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
        VALUES(@text,@en,@english,0,0,@actor,@now),(@text,@ar,@arabic,0,0,@actor,@now);
        UPDATE @defs SET Func=@id WHERE Code=@code;

    END;
    INSERT dbo.tb_Auth_CrudItem(CrudInfoId,ParentId,Method,[Action],ApiPath,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT d.Func,0,r.Verb,IIF(d.Op='view','query',d.Op),r.Path,0,0,@actor,@now
    FROM @routes r JOIN @defs d ON d.Code=r.Module+'.'+r.Op WHERE NOT EXISTS
      (SELECT 1 FROM dbo.tb_Auth_CrudItem i WHERE i.CrudInfoId=d.Func AND i.Method=r.Verb AND i.ApiPath=r.Path AND i.IsDeleted=0);
    UPDATE m SET CrudInfoId=d.Func,AllowAny=0,UpdaterId=0,UpdaterNic=@actor,UpdateTime=@now
    FROM dbo.tb_Auth_AppsMenu m JOIN @pages p ON m.Id=p.MenuId JOIN @defs d ON d.Code=p.Code+'.view';
    IF @@ROWCOUNT<>6 THROW 51707,'Unexpected menu count',1;


END
IF EXISTS(SELECT 1 FROM @defs WHERE Func IS NULL)
 OR EXISTS(SELECT 1 FROM @pages p JOIN dbo.tb_Auth_AppsMenu m ON m.Id=p.MenuId
    JOIN @defs d ON d.Code=p.Code+'.view' WHERE ISNULL(m.CrudInfoId,0)<>d.Func OR m.AllowAny<>0)
 OR EXISTS(SELECT 1 FROM @routes r JOIN @defs d ON d.Code=r.Module+'.'+r.Op WHERE NOT EXISTS
    (SELECT 1 FROM dbo.tb_Auth_CrudItem i WHERE i.CrudInfoId=d.Func AND i.Method=r.Verb AND i.ApiPath=r.Path AND i.IsDeleted=0))
    THROW 51710,'Incomplete AI permissions',1;

-- 升级已有菜单及其功能名称。只替换旧版默认值，保留人工翻译和授权关系。
DECLARE @renames TABLE(Code varchar(50),LangId int,OldName nvarchar(100),NewName nvarchar(100),PRIMARY KEY(Code,LangId));
INSERT @renames VALUES
('ocrai.recognition',0,N'识别记录',N'AI识别记录'),
('ocrai.recognition',@en,N'Recognition history',N'AI recognition history'),
('ocrai.recognition',@ar,N'سجل التعرف',N'سجل التعرف بالذكاء الاصطناعي'),
('ocrai.ai-model-price',0,N'模型价格管理',N'AI模型价格'),
('ocrai.ai-model-price',@en,N'Model pricing',N'AI model pricing'),
('ocrai.ai-model-price',@ar,N'أسعار النماذج',N'أسعار نماذج الذكاء الاصطناعي');

DECLARE @labels TABLE(NameId int,LangId int,OldName nvarchar(200),NewName nvarchar(200),PRIMARY KEY(NameId,LangId));
INSERT @labels
SELECT m.NameLtId,r.LangId,r.OldName,r.NewName
FROM @renames r JOIN dbo.tb_Auth_AppsMenu m ON m.AppsId=@app AND m.MenuCode=r.Code AND m.IsDeleted=0
UNION ALL
SELECT f.NameLtId,r.LangId,CONCAT(r.OldName,N' · ',s.Label),CONCAT(r.NewName,N' · ',s.Label)
FROM @renames r CROSS JOIN @actions a
JOIN dbo.tb_Auth_CrudInfo f ON f.AppsId=@app AND f.CrudCode=r.Code+'.'+a.Op AND f.IsDeleted=0
CROSS APPLY (VALUES(CASE r.LangId WHEN 0 THEN a.Zh WHEN @en THEN a.En ELSE a.Ar END)) s(Label);

UPDATE t SET DefaultVal=r.NewName,UpdaterId=0,UpdaterNic=@actor,UpdateTime=@now
FROM dbo.tb_Basc_LangText t JOIN @labels r ON r.NameId=t.Id AND r.LangId=0
WHERE t.IsDeleted=0 AND t.DefaultVal=r.OldName;
UPDATE i SET LangTextVal=r.NewName,UpdaterId=0,UpdaterNic=@actor,UpdateTime=@now
FROM dbo.tb_Basc_LangTextItem i JOIN @labels r ON r.NameId=i.LangTextId AND r.LangId=i.LanguageId
WHERE i.IsDeleted=0 AND i.LangTextVal=r.OldName;

SELECT (SELECT COUNT(*) FROM @pages) Pages,(SELECT COUNT(*) FROM @defs) Permissions,(SELECT COUNT(*) FROM @routes) Routes;
COMMIT;
END TRY
BEGIN CATCH
    IF XACT_STATE()<>0 ROLLBACK;
    THROW;
END CATCH;
