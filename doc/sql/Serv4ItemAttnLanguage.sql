-- 仅供 Serv5Attn.sql 拆分前在 LinkWinBase 初始化。升级后名称由 Base.Serv5Attn 维护，请勿重跑。
SET XACT_ABORT ON;
SET NOCOUNT ON;
IF DB_NAME()<>N'LinkWinBase' THROW 51000,'Expected LinkWinBase',1;
BEGIN TRY
    BEGIN TRAN;
    DECLARE @lock int;
    EXEC @lock=sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
    IF @lock<0 THROW 51001,'Language configuration busy',1;
    DECLARE @app int=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BZSS' AND IsDeleted=0),
        @creator int,@nick varchar(50),@now datetime=SYSUTCDATETIME(),@area int,
        @en int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='en' AND IsDeleted=0 AND IsActived=1),
        @ar int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='ar' AND IsDeleted=0 AND IsActived=1);
    SELECT TOP 1 @creator=Id,@nick=NickName FROM dbo.tb_Auth_User WHERE IsAdmin=1 AND IsDeleted=0 ORDER BY Id;
    IF @nick IS NULL OR @en IS NULL OR @ar IS NULL OR @app IS NULL THROW 51002,'Missing configuration',1;
    IF NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea WHERE AppsId=@app AND AreaCode='Base.Serv4ItemAttn' AND IsDeleted=0)
        INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
        VALUES(@app,0,3,'Base.Serv4ItemAttn',N'产品服务附件',0,0,@creator,@nick,@now);
    SET @area=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=@app AND AreaCode='Base.Serv4ItemAttn' AND IsDeleted=0);
    IF NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea WHERE Id=@area AND AreaType=3) THROW 51003,'Expected BZSS data area',1;

    DECLARE @dict TABLE(Code varchar(100) PRIMARY KEY,Zh nvarchar(255),En nvarchar(255),Ar nvarchar(255));
    INSERT @dict VALUES
    ('BL',N'提单B/L',N'Bill of Lading (B/L)',N'بوليصة الشحن'),
    ('Invoice',N'发票Invoice',N'Invoice',N'الفاتورة'),
    ('SCoC',N'装运符合性证书',N'Shipment Certificate of Conformity (SCoC)',N'شهادة مطابقة الإرسالية'),
    ('GoodsSaber',N'货物Saber证书',N'SABER Product Certificate',N'شهادة سابر للمنتج'),
    ('PackingList',N'箱单Packing List',N'Packing List',N'قائمة التعبئة'),
    ('ConsigneeCR',N'收件人CR证书',N'Consignee Commercial Registration (CR)',N'السجل التجاري للمرسل إليه'),
    ('NationalAddress',N'收件人国家地址',N'Consignee National Address',N'العنوان الوطني للمرسل إليه'),
    ('VATCertificate',N'收件人VAT证书',N'Consignee VAT Certificate',N'شهادة ضريبة القيمة المضافة للمرسل إليه'),
    ('ConsigneeFASA',N'收件人FASA授权函',N'Consignee FASA Authorization Letter',N'خطاب تفويض FASA من المرسل إليه'),
    ('EmptyReturnLG',N'空柜退回担保函',N'Empty Container Return Guarantee',N'خطاب ضمان إعادة الحاوية الفارغة'),
    ('ConsigneeLOA',N'收件人商会授权函',N'Consignee Chamber of Commerce Authorization Letter',N'خطاب تفويض الغرفة التجارية للمرسل إليه'),
    ('CustOperatorLOA',N'操作员授权函',N'Operator Authorization Letter',N'خطاب تفويض المشغّل'),
    ('InformationForDO',N'索要DO信息函',N'Request for Delivery Order Information',N'خطاب طلب معلومات إذن التسليم'),
    ('ReturnSlip',N'空柜退还卡',N'Empty Container Return Slip',N'بطاقة إعادة الحاوية الفارغة'),
    ('Duty',N'关税(初步报关单)',N'Customs Duty (Preliminary Customs Declaration)',N'الرسوم الجمركية (البيان الجمركي الأولي)');

    DECLARE @rows TABLE(Id int PRIMARY KEY,Code varchar(100),Zh nvarchar(255),Idx int,TextCode varchar(50),Lt int);
    INSERT @rows SELECT Id,AttnType,Remark,SortIndex,CONCAT('Name.',Id),NameLtId
        FROM LinkWinBzss.dbo.tb_Base_Serv4ItemAttn WITH(UPDLOCK,HOLDLOCK) WHERE IsDeleted=0;
    IF EXISTS(SELECT 1 FROM @rows WHERE Lt IS NULL AND NULLIF(LTRIM(RTRIM(Zh)),N'') IS NULL)
        THROW 51004,'Missing Chinese attachment name',1;
    IF EXISTS(SELECT 1 FROM @rows r LEFT JOIN dbo.tb_Basc_LangText t ON t.AreaId=@area AND t.TextCode=r.TextCode AND t.IsDeleted=0
        WHERE (r.Lt IS NOT NULL AND (t.Id IS NULL OR t.Id<>r.Lt)) OR (r.Lt IS NULL AND t.Id IS NOT NULL AND t.DefaultVal<>r.Zh))
        THROW 51005,'Conflicting attachment text',1;
    DECLARE @added int,@linked int,@translated int;
    INSERT dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT @area,r.TextCode,r.Code,r.Zh,r.Idx,0,@creator,@nick,@now FROM @rows r
    WHERE r.Lt IS NULL AND NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangText WHERE AreaId=@area AND TextCode=r.TextCode AND IsDeleted=0);
    SET @added=@@ROWCOUNT;
    UPDATE a SET NameLtId=t.Id FROM LinkWinBzss.dbo.tb_Base_Serv4ItemAttn a JOIN @rows r ON r.Id=a.Id
    JOIN dbo.tb_Basc_LangText t ON t.AreaId=@area AND t.TextCode=r.TextCode AND t.IsDeleted=0 WHERE a.NameLtId IS NULL;
    SET @linked=@@ROWCOUNT;
    IF EXISTS(SELECT r.Id FROM @rows r LEFT JOIN dbo.tb_Basc_LangText t ON t.AreaId=@area AND t.TextCode=r.TextCode AND t.IsDeleted=0
        GROUP BY r.Id HAVING COUNT(t.Id)<>1) OR @linked<>(SELECT COUNT(*) FROM @rows WHERE Lt IS NULL)
        THROW 51006,'Attachment text link check failed',1;
    INSERT dbo.tb_Basc_LangTextItem(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT t.Id,v.Lang,v.Val,0,@creator,@nick,@now FROM @rows r JOIN @dict d ON d.Code=r.Code
    JOIN dbo.tb_Basc_LangText t ON t.AreaId=@area AND t.TextCode=r.TextCode AND t.IsDeleted=0 AND t.DefaultVal=d.Zh
    CROSS APPLY(VALUES(@en,d.En),(@ar,d.Ar))v(Lang,Val)
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangTextItem WHERE LangTextId=t.Id AND LanguageId=v.Lang AND IsDeleted=0);
    SET @translated=@@ROWCOUNT;
    COMMIT;
    SELECT @area AreaId,@added NewNames,@linked Linked,@translated NewTranslations;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
