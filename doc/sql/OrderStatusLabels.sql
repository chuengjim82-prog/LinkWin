-- 现有库只更新两个一级状态的显示名称，保留业务值和语言编码。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME()<>N'LinkWinBzss' THROW 51000,'Expected LinkWinBzss',1;
BEGIN TRY
    BEGIN TRAN;
    DECLARE @lock int;
    EXEC @lock=LinkWinBase.sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',
        @LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
    IF @lock<0 THROW 51001,'Language configuration busy',1;

    DECLARE @names TABLE(Id int PRIMARY KEY, Statusi int UNIQUE, Zh nvarchar(50), En nvarchar(50), Ar nvarchar(50));
    INSERT @names
    SELECT t.Id,d.Statusi,v.Zh,v.En,v.Ar
    FROM dbo.tb_Base_Serv6Status d
    JOIN LinkWinBase.dbo.tb_Basc_LangText t ON t.Id=d.NameLtId AND t.IsDeleted=0 AND t.TextCode=d.Statuss
    JOIN LinkWinBase.dbo.tb_Basc_LangArea a ON a.Id=t.AreaId AND a.AreaCode='Base.Serv6Status' AND a.IsDeleted=0
    JOIN LinkWinBase.dbo.tb_Auth_AppsInfo app ON app.Id=a.AppsId AND app.AppsCode='BZSS' AND app.IsDeleted=0
    JOIN (VALUES(20,'Mgmt.PendingApproval',N'待审核',N'Awaiting review',N'بانتظار المراجعة'),
                (30,'Mgmt.Confirmed',N'执行中',N'In progress',N'قيد التنفيذ')) v(N,Code,Zh,En,Ar)
        ON d.Statusi=v.N AND d.Statuss=v.Code
    WHERE d.StatusLevel=1 AND d.ObjectType=1 AND d.ServKindId IS NULL AND d.IsDeleted=0;
    IF @@ROWCOUNT<>2 THROW 51002,'Expected two order statuses',1;

    UPDATE t SET DefaultVal=n.Zh
    FROM LinkWinBase.dbo.tb_Basc_LangText t JOIN @names n ON n.Id=t.Id;
    UPDATE i SET LangTextVal=CASE l.LangCode WHEN 'en' THEN n.En ELSE n.Ar END
    FROM LinkWinBase.dbo.tb_Basc_LangTextItem i JOIN @names n ON n.Id=i.LangTextId
    JOIN LinkWinBase.dbo.tb_Basc_Language l ON l.Id=i.LanguageId
    WHERE i.IsDeleted=0 AND l.IsDeleted=0 AND l.LangCode IN ('en','ar');
    IF @@ROWCOUNT<>4 THROW 51003,'Expected four translations',1;
    COMMIT;
    SELECT n.Statusi,t.DefaultVal,l.LangCode,i.LangTextVal
    FROM @names n JOIN LinkWinBase.dbo.tb_Basc_LangText t ON t.Id=n.Id
    JOIN LinkWinBase.dbo.tb_Basc_LangTextItem i ON i.LangTextId=t.Id AND i.IsDeleted=0
    JOIN LinkWinBase.dbo.tb_Basc_Language l ON l.Id=i.LanguageId AND l.LangCode IN ('en','ar');
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
