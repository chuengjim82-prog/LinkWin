-- LinkWinBase 第一批。只补充缺失的初始语言和菜单，保留已维护的配置。
SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinBase' THROW 51000,'Expected LinkWinBase',1;
BEGIN TRAN;
DECLARE @lock int;
EXEC @lock=sys.sp_getapplock @Resource='LinkWin.LanguageAdmin', @LockMode='Exclusive', @LockTimeout=10000;
IF @lock<0 THROW 51001,'Language configuration busy',1;
DECLARE @app bigint=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BASE' AND IsDeleted=0);
DECLARE @creator bigint,@nick nvarchar(64);
SELECT TOP 1 @creator=Id,@nick=NickName FROM dbo.tb_Auth_User WHERE IsAdmin=1 AND IsDeleted=0 ORDER BY Id;
IF @app IS NULL OR @creator IS NULL THROW 51002,'Missing BASE application or administrator',1;

DECLARE @hasDefault bit=CASE WHEN EXISTS(SELECT 1 FROM dbo.tb_Basc_Language WHERE IsDeleted=0 AND IsDefault=1) THEN 1 ELSE 0 END;
INSERT dbo.tb_Basc_Language (LangCode,LngNameCn,LngNameNl,SortIndex,IsDefault,IsFromRtl,IsActived,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT v.code,v.cn,v.nl,v.idx,CASE WHEN v.code='zh' AND @hasDefault=0 THEN 1 ELSE 0 END,v.rtl,1,0,@creator,@nick,SYSUTCDATETIME()
FROM (VALUES ('zh',N'中文',N'中文',1,0),('en',N'英语',N'English',2,0),('ar',N'阿拉伯语',N'العربية',3,1)) v(code,cn,nl,idx,rtl)
WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_Language WHERE LangCode=v.code);
IF (SELECT COUNT(*) FROM dbo.tb_Basc_Language WHERE IsDeleted=0 AND IsDefault=1)<>1
    OR EXISTS(SELECT 1 FROM dbo.tb_Basc_Language WHERE IsDeleted=0 AND IsDefault=1 AND IsActived=0)
    THROW 51003,'Check default language',1;

IF NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudMenu WITH(UPDLOCK,HOLDLOCK) WHERE AppsId=@app AND MenuCode='i18n' AND IsDeleted=0)
INSERT dbo.tb_Auth_CrudMenu(AppsId,ParentId,MenuCode,MenuName,MenuType,IconName,SortIndex,IsHided,AllowAny,IsDeleted,CreatorId,CreatorNic,CreateTime)
VALUES(@app,0,'i18n',N'多语言管理','dir','GlobalOutlined',40,0,0,0,@creator,@nick,SYSUTCDATETIME());
DECLARE @root bigint=(SELECT Id FROM dbo.tb_Auth_CrudMenu WHERE AppsId=@app AND MenuCode='i18n' AND IsDeleted=0 AND ParentId=0 AND MenuType='dir');
IF @root IS NULL THROW 51004,'Invalid language menu parent',1;
INSERT dbo.tb_Auth_CrudMenu(AppsId,ParentId,MenuCode,MenuName,MenuType,IconName,RoutePath,SortIndex,IsHided,AllowAny,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT @app,@root,v.code,v.title,'menu',v.icon,v.route,v.idx,0,0,0,@creator,@nick,SYSUTCDATETIME()
FROM (VALUES ('i18n.languages',N'语言配置','GlobalOutlined','/languages',10),
             ('i18n.texts',N'语言维护','FormOutlined','/lang-texts',20)) v(code,title,icon,route,idx)
WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudMenu WITH(UPDLOCK,HOLDLOCK) WHERE AppsId=@app AND (MenuCode=v.code OR RoutePath=v.route) AND IsDeleted=0);
COMMIT;
