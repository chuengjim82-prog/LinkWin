USE LinkWinBase;
SET XACT_ABORT ON;
SET NOCOUNT ON;
BEGIN TRANSACTION;
DECLARE @lock int;
EXEC @lock=sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
IF @lock<0 THROW 51003,N'语言资源繁忙，请重试',1;
DECLARE @kind int, @area int, @item int, @now datetime = GETUTCDATE();
SELECT @kind=k.Id,@area=l.AreaId
FROM dbo.tb_Basc_OptionKind k WITH (UPDLOCK,HOLDLOCK)
JOIN dbo.tb_Basc_OptionItem i ON i.KindId=k.Id AND i.IsDeleted=0 AND i.ItemCode='3'
JOIN dbo.tb_Basc_LangItem l ON l.Id=i.NameLtId AND l.IsDeleted=0
WHERE k.KindCode='PriceMode' AND k.IsDeleted=0 AND l.TextCode='PriceMode.3';
IF @@ROWCOUNT<>1 THROW 51000,N'请先核对计价方式的阶梯价选项',1;
SELECT @item=Id FROM dbo.tb_Basc_LangItem WITH (UPDLOCK,HOLDLOCK)
WHERE AreaId=@area AND TextCode='PriceMode.4' AND IsDeleted=0;
IF @item IS NULL
BEGIN
    INSERT dbo.tb_Basc_LangItem(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    VALUES(@area,'PriceMode.4','4',N'路线价',4,0,0,'system',@now);
    SET @item=SCOPE_IDENTITY();
END;
IF NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_OptionItem WHERE KindId=@kind AND ItemCode='4' AND IsDeleted=0)
    INSERT dbo.tb_Basc_OptionItem(KindId,ItemCode,NameLtId,NameLtCn,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT @kind,'4',Id,DefaultVal,4,0,0,'system',@now FROM dbo.tb_Basc_LangItem WHERE Id=@item;
IF NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_OptionItem WHERE KindId=@kind AND ItemCode='4' AND IsDeleted=0 AND NameLtId=@item AND NameLtCn=N'路线价')
    THROW 51000,N'计价方式 4 已被占用',1;
INSERT dbo.tb_Basc_LangText(LangItemId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT @item,l.Id,v.val,0,0,'system',@now
FROM (VALUES('zh',N'路线价'),('en',N'Route pricing'),('ar',N'التسعير حسب المسار')) v(code,val)
JOIN dbo.tb_Basc_Language l ON l.LangCode=v.code AND l.IsDeleted=0
WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangText WHERE LangItemId=@item AND LanguageId=l.Id AND IsDeleted=0);
DECLARE @app int=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BZSS' AND IsDeleted=0);
IF @app IS NULL THROW 51000,N'未找到业务应用',1;
IF NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea WHERE AppsId=@app AND AreaCode='Quote.Pricing' AND IsDeleted=0)
    INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    VALUES(@app,0,2,'Quote.Pricing',N'报价计价',52,0,0,'system',@now);
DECLARE @areaId int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=@app AND AreaType=2 AND AreaCode='Quote.Pricing' AND IsDeleted=0);
IF @areaId IS NULL THROW 51000,N'报价计价后台语言区域异常',1;
DECLARE @labels TABLE(Code varchar(50) PRIMARY KEY,Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250));
INSERT @labels VALUES
('Mode',N'计价收费请选择固定价、阶梯价或路线价',N'Choose fixed, tiered or route pricing.',N'اختر السعر الثابت أو التسعير المتدرج أو التسعير حسب المسار.'),
('Required',N'请填写路线价',N'Enter at least one route price.',N'أدخل سعر مسار واحد على الأقل.'),
('Invalid',N'派送路线或关联站点无效',N'The delivery route or linked stop is invalid.',N'مسار التوصيل أو المحطة المرتبطة غير صالحة.'),
('Duplicate',N'同一路线和站点不能重复计价',N'Each route and stop combination must be unique.',N'لا يمكن تكرار السعر لنفس المسار والمحطة.'),
('Remark',N'路线价备注不能超过 255 个字符',N'Route price notes cannot exceed 255 characters.',N'يجب ألا تتجاوز ملاحظات سعر المسار 255 حرفًا.'),
('Unexpected',N'仅路线价允许设置派送路线',N'Only route pricing accepts delivery routes.',N'يمكن تحديد مسارات التوصيل فقط عند التسعير حسب المسار.'),
('Price',N'价格超出范围或超过三位小数',N'Price out of range or more than three decimal places.',N'السعر خارج النطاق أو يتجاوز ثلاث منازل عشرية.'),
('Incomplete',N'报价价格未完整保存',N'Some prices could not be saved.',N'تعذّر حفظ جميع الأسعار.');
INSERT dbo.tb_Basc_LangItem(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT @areaId,v.Code,v.Code,v.Zh,0,0,0,'system',@now FROM @labels v
WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangItem i WHERE i.AreaId=@areaId AND i.TextCode=v.Code AND i.IsDeleted=0);
INSERT dbo.tb_Basc_LangText(LangItemId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT i.Id,l.Id,t.val,0,0,'system',@now FROM @labels v
JOIN dbo.tb_Basc_LangItem i ON i.AreaId=@areaId AND i.IsDeleted=0 AND i.TextCode=v.Code
CROSS APPLY (VALUES('en',v.En),('ar',v.Ar)) t(code,val)
JOIN dbo.tb_Basc_Language l ON l.LangCode=t.code AND l.IsDeleted=0
WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangText x WHERE x.LangItemId=i.Id AND x.LanguageId=l.Id AND x.IsDeleted=0);

-- 沿用各报价明细查询权限。尚未启用功能映射的环境保持原有授权策略。
INSERT dbo.tb_Auth_CrudItem(CrudInfoId,ParentId,Method,[Action],ApiPath,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT DISTINCT i.CrudInfoId,0,'GET',i.[Action],i.ApiPath+'/route-options',0,0,'system',@now
FROM dbo.tb_Auth_CrudItem i
JOIN dbo.tb_Auth_CrudInfo f ON f.Id=i.CrudInfoId AND f.IsDeleted=0
JOIN dbo.tb_Auth_AppsInfo a ON a.Id=f.AppsId AND a.IsDeleted=0 AND a.AppsCode='BZSS'
WHERE i.IsDeleted=0 AND i.Method='GET' AND i.ApiPath IN
    ('/api/finsxs/bj-item','/api/finsxs/bj-tpl-item','/api/finscg/bj-item','/api/finscg/bj-tpl-item')
AND NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudItem x WITH(UPDLOCK,HOLDLOCK)
    WHERE x.CrudInfoId=i.CrudInfoId AND x.IsDeleted=0 AND x.Method='GET' AND x.ApiPath=i.ApiPath+'/route-options');
COMMIT;
SELECT l.LangCode,t.LangTextVal FROM dbo.tb_Basc_LangText t
JOIN dbo.tb_Basc_Language l ON l.Id=t.LanguageId WHERE t.LangItemId=@item AND t.IsDeleted=0;
