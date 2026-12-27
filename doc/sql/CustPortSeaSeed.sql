-- 一次性初始化空口岸表。沿用旧达曼港 ID，保留授权关联。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME() <> 'LinkWinBzss' THROW 51500, 'Expected LinkWinBzss', 1;
BEGIN TRY
    BEGIN TRAN;
    DECLARE @lock int;
    EXEC @lock=LinkWinBase.sys.sp_getapplock @Resource='LinkWin.LanguageAdmin', @LockMode='Exclusive',
        @LockOwner='Transaction', @LockTimeout=10000;
    IF @lock<0 THROW 51501,'Language configuration busy',1;
    DECLARE @sa int=(SELECT Id FROM LinkWinBase.dbo.tb_Basc_Country WHERE Code2='SA' AND IsDeleted=0),
        @area int=(SELECT l.Id FROM LinkWinBase.dbo.tb_Basc_LangArea l JOIN LinkWinBase.dbo.tb_Auth_AppsInfo a
            ON a.Id=l.AppsId AND a.AppsCode='BZSS' AND a.IsDeleted=0
            WHERE l.AreaCode='Base.CustPort' AND l.AreaType=3 AND l.IsDeleted=0),
        @now datetime=SYSUTCDATETIME();
    IF @sa IS NULL OR @area IS NULL THROW 51502,'Missing country or language area',1;
    DECLARE @ports TABLE (Id int,Num int,Code varchar(50),Zh nvarchar(50),En nvarchar(100),Ar nvarchar(100));
    INSERT @ports VALUES (1,10,'JEDDAH',N'吉达港',N'Jeddah Islamic Port',N'ميناء جدة الإسلامي'),
        (2,30,'DAMMAM',N'达曼港',N'King Abdul Aziz Sea Port',N'ميناء الملك عبد العزيز بالدمام');
    IF EXISTS (SELECT 1 FROM dbo.tb_Base_CustPort WITH(TABLOCKX,HOLDLOCK))
    BEGIN
        IF EXISTS (SELECT Id,Num,Code FROM @ports EXCEPT SELECT Id,Num,Code FROM dbo.tb_Base_CustPort WHERE IsDeleted=0 AND CountryId=@sa)
            THROW 51503,'Existing customs ports require manual mapping',1;
    END
    ELSE
    BEGIN
        IF NOT EXISTS(SELECT 1 FROM dbo.vw_Base_SuppCustPort WHERE Id=2 AND Code='DAMMAM' AND CountryId=@sa)
            OR EXISTS(SELECT 1 FROM dbo.tb_Base_ConsigneeNo WITH(UPDLOCK,HOLDLOCK) WHERE CustPortId<>2)
            OR EXISTS(SELECT 1 FROM dbo.tb_Order_Waybill WITH(UPDLOCK,HOLDLOCK) WHERE CustomsPortId<>2)
            THROW 51504,'Check legacy port references',1;
        DECLARE @texts TABLE (Id int, TextCode varchar(100));
        INSERT LinkWinBase.dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
        OUTPUT inserted.Id,inserted.TextCode INTO @texts
        SELECT @area,CONCAT('Name.',Id),Code,Zh,Num,0,0,N'CustPortSeed',@now FROM @ports;
        INSERT LinkWinBase.dbo.tb_Basc_LangTextItem(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
        SELECT t.Id,l.Id,IIF(l.LangCode='en',p.En,p.Ar),0,0,N'CustPortSeed',@now
        FROM @ports p JOIN @texts t ON t.TextCode=CONCAT('Name.',p.Id)
        CROSS JOIN LinkWinBase.dbo.tb_Basc_Language l WHERE l.LangCode IN ('en','ar') AND l.IsDeleted=0;
        SET IDENTITY_INSERT dbo.tb_Base_CustPort ON;
        INSERT dbo.tb_Base_CustPort(Id,Num,Code,NameLtId,CountryId,PortType,SortIndex,IsActived,IsDeleted,CreatorId,CreatorNic,CreateTime)
        SELECT p.Id,p.Num,p.Code,t.Id,@sa,'SeaPort',p.Num,1,0,0,N'CustPortSeed',@now
        FROM @ports p JOIN @texts t ON t.TextCode=CONCAT('Name.',p.Id);
        IF @@ROWCOUNT<>2 THROW 51505,'Missing port',1;
        SET IDENTITY_INSERT dbo.tb_Base_CustPort OFF;
    END;
    COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
SELECT p.Id,p.Num,p.Code,t.DefaultVal,COUNT(n.Id) Authorizations
FROM dbo.tb_Base_CustPort p JOIN LinkWinBase.dbo.tb_Basc_LangText t ON p.NameLtId=t.Id
LEFT JOIN dbo.tb_Base_ConsigneeNo n ON n.CustPortId=p.Id AND n.IsDeleted=0
WHERE p.Id IN (1,2) GROUP BY p.Id,p.Num,p.Code,t.DefaultVal;
