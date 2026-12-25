-- LinkWinBase，先安装 MenuSeed.sql。沿用现有菜单 Id 和自定义名称。
SET XACT_ABORT ON;
IF DB_NAME() <> N'LinkWinBase' THROW 51140,'Expected LinkWinBase',1;
BEGIN TRANSACTION;
EXEC dbo.usp_LinkWinSeedMenu 'BASE',NULL,'accounts',N'账号管理',N'Account management',N'إدارة الحسابات','SafetyCertificateOutlined',NULL,5,0;
EXEC dbo.usp_LinkWinSeedMenu 'BASE','accounts','auth.sessions',N'在线用户',N'Active sessions',N'الجلسات النشطة','DesktopOutlined','/auth/sessions',50,0;
DECLARE @app int=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BASE' AND IsDeleted=0);
DECLARE @parent int=(SELECT Id FROM dbo.tb_Auth_AppsMenu WHERE AppsId=@app AND MenuCode='accounts' AND IsDeleted=0);
DECLARE @old int=(SELECT Id FROM dbo.tb_Auth_AppsMenu WHERE AppsId=@app AND MenuCode='auth' AND IsDeleted=0);
DECLARE @menus TABLE (Code varchar(50) PRIMARY KEY, Sort int);
INSERT @menus VALUES ('auth.users',10),('auth.apps-infos',20),('auth.apps-menus',30),('auth.apps-users',40);
IF EXISTS (SELECT 1 FROM @menus t WHERE (SELECT COUNT(*) FROM dbo.tb_Auth_AppsMenu
    WHERE AppsId=@app AND MenuCode=t.Code AND IsDeleted=0 AND ParentId IN (@old,@parent))<>1)
    THROW 51141,'Check existing account menus',1;
UPDATE m SET ParentId=@parent,SortIndex=t.Sort,AllowAny=0
FROM dbo.tb_Auth_AppsMenu m JOIN @menus t ON m.MenuCode=t.Code
WHERE m.AppsId=@app AND m.IsDeleted=0 AND m.ParentId IN (@old,@parent);
UPDATE t SET DefaultVal=CASE m.MenuCode WHEN 'auth.users' THEN N'用户管理' ELSE N'应用授权' END
FROM dbo.tb_Basc_LangText t JOIN dbo.tb_Auth_AppsMenu m ON m.NameLtId=t.Id
WHERE m.AppsId=@app AND m.ParentId=@parent AND m.IsDeleted=0 AND t.IsDeleted=0
    AND ((m.MenuCode='auth.users' AND t.DefaultVal=N'用户列表') OR (m.MenuCode='auth.apps-users' AND t.DefaultVal=N'应用用户'));
COMMIT;
