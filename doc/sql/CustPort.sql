-- 在 LinkWinBase 执行。仅初始化清关口岸，保留已有译文和角色授权。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME()<>N'LinkWinBase' THROW 51500,'Expected LinkWinBase',1;
BEGIN TRAN;
DECLARE @lock int;
EXEC @lock=sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',@LockMode='Exclusive',
    @LockOwner='Transaction',@LockTimeout=10000;
IF @lock<0 THROW 51501,'Language configuration busy',1;

DECLARE @app int=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BZSS' AND IsDeleted=0),
    @en int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='en' AND IsDeleted=0),
    @ar int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='ar' AND IsDeleted=0),
    @uid int,@nic nvarchar(50),@now datetime=SYSUTCDATETIME();
SELECT TOP(1) @uid=Id,@nic=NickName FROM dbo.tb_Auth_User
WHERE IsAdmin=1 AND IsActived=1 AND IsDeleted=0 ORDER BY Id;
DECLARE @parent int=(SELECT Id FROM dbo.tb_Auth_AppsMenu WHERE AppsId=@app AND ParentId=0
    AND MenuCode='bzss.base' AND MenuType='dir' AND IsDeleted=0);
IF @parent IS NULL OR @uid IS NULL OR @en IS NULL OR @ar IS NULL
    THROW 51502,'Missing BZSS base menu, admin or languages',1;

INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT @app,0,v.Kind,v.Code,N'清关口岸',40,0,@uid,@nic,@now
FROM (VALUES (3,'Base.CustPort'),(1,'Page.CustPort')) v(Kind,Code)
WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea WHERE AppsId=@app AND AreaCode=v.Code AND IsDeleted=0);
DECLARE @page int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=@app AND AreaType=1 AND AreaCode='Page.CustPort' AND IsDeleted=0);
IF @page IS NULL OR NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea WHERE AppsId=@app AND AreaType=3 AND AreaCode='Base.CustPort' AND IsDeleted=0)
    THROW 51503,'Unexpected CustPort language area',1;

-- 名称按业务主键生成 Name.{Id}，与应用的多语言写入逻辑保持一致。
DECLARE @seed TABLE(Seq int PRIMARY KEY,Area varchar(50),Code varchar(50),SortIndex int,
    Zh nvarchar(100),En nvarchar(150),Ar nvarchar(150),RowId int,TextId int);
INSERT @seed(Seq,Area,Code,SortIndex,Zh,En,Ar) VALUES
(1,'Basc.OptionKind','PortType',4,N'口岸类型',N'Port type',N'نوع المنفذ'),
(2,'Basc.OptionItem','SeaPort',1,N'海运港口',N'Seaport',N'ميناء بحري'),
(3,'Basc.OptionItem','AirPort',2,N'空运机场',N'Airport',N'مطار'),
(4,'Basc.OptionItem','LandPort',3,N'陆运口岸',N'Land border crossing',N'منفذ بري'),
(5,'Auth.CrudInfo','cust-port.view',1,N'BZSS · 查询清关口岸',N'BZSS · View customs ports',N'BZSS · عرض منافذ التخليص الجمركي'),
(6,'Auth.CrudInfo','cust-port.create',2,N'BZSS · 新增清关口岸',N'BZSS · Add customs ports',N'BZSS · إضافة منافذ التخليص الجمركي'),
(7,'Auth.CrudInfo','cust-port.edit',3,N'BZSS · 编辑清关口岸',N'BZSS · Edit customs ports',N'BZSS · تعديل منافذ التخليص الجمركي'),
(8,'Auth.CrudInfo','cust-port.delete',4,N'BZSS · 删除清关口岸',N'BZSS · Delete customs ports',N'BZSS · حذف منافذ التخليص الجمركي'),
(9,'Auth.AppsMenu','bzss.cust-ports',40,N'清关口岸',N'Customs ports',N'منافذ التخليص الجمركي');

DECLARE @seq int=1,@area int,@code varchar(50),@sort int,@zh nvarchar(100),
    @id int,@text int,@kind int,@view int,@route varchar(80)='/base/cust-port';
WHILE @seq<=9
BEGIN
    SELECT @area=NULL,@id=NULL,@text=NULL;
    SELECT @code=s.Code,@sort=s.SortIndex,@zh=s.Zh,@area=a.Id FROM @seed s
    JOIN dbo.tb_Basc_LangArea a ON a.AppsId=0 AND a.AreaType=3 AND a.AreaCode=s.Area AND a.IsDeleted=0
    WHERE s.Seq=@seq;
    IF @area IS NULL THROW 51504,'Missing shared data language area',1;
    IF @seq=1
        SELECT @id=Id,@text=NameLtId FROM dbo.tb_Basc_OptionKind WITH(UPDLOCK,HOLDLOCK)
        WHERE AppsId=@app AND KindCode=@code AND IsDeleted=0;
    ELSE IF @seq<=4
        SELECT @id=Id,@text=NameLtId FROM dbo.tb_Basc_OptionItem WITH(UPDLOCK,HOLDLOCK)
        WHERE KindId=@kind AND ItemCode=@code AND IsDeleted=0;
    ELSE IF @seq<=8
        SELECT @id=Id,@text=NameLtId FROM dbo.tb_Auth_CrudInfo WITH(UPDLOCK,HOLDLOCK)
        WHERE AppsId=@app AND CrudCode=@code AND IsDeleted=0;
    ELSE
        SELECT @id=Id,@text=NameLtId FROM dbo.tb_Auth_AppsMenu WITH(UPDLOCK,HOLDLOCK)
        WHERE AppsId=@app AND MenuCode=@code AND IsDeleted=0;
    IF @id IS NULL
    BEGIN
        INSERT dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
        VALUES(@area,CONCAT('Pending.',NEWID()),@code,@zh,@sort,0,@uid,@nic,@now);
        SET @text=SCOPE_IDENTITY();
        IF @seq=1
            INSERT dbo.tb_Basc_OptionKind(AppsId,KindCode,NameLtId,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
            VALUES(@app,@code,@text,@sort,0,@uid,@nic,@now);
        ELSE IF @seq<=4
            INSERT dbo.tb_Basc_OptionItem(KindId,ItemCode,NameLtId,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
            VALUES(@kind,@code,@text,@sort,0,@uid,@nic,@now);
        ELSE IF @seq<=8
            INSERT dbo.tb_Auth_CrudInfo(AppsId,ParentId,CrudCode,NameLtId,CrudType,DataInfoId,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
            VALUES(@app,IIF(@seq=5,0,@view),@code,@text,IIF(@seq=5,2,3),0,@sort,0,@uid,@nic,@now);
        ELSE
            INSERT dbo.tb_Auth_AppsMenu(AppsId,ParentId,CrudInfoId,MenuCode,NameLtId,MenuType,IconName,RoutePath,
                SortIndex,IsHided,AllowAny,IsDeleted,CreatorId,CreatorNic,CreateTime)
            VALUES(@app,@parent,@view,@code,@text,'menu','EnvironmentOutlined',@route,@sort,0,0,0,@uid,@nic,@now);
        SET @id=SCOPE_IDENTITY();
        UPDATE dbo.tb_Basc_LangText SET TextCode=CONCAT('Name.',@id) WHERE Id=@text;
    END;
    IF NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangText WHERE Id=@text AND AreaId=@area AND IsDeleted=0)
        THROW 51505,'Unexpected language reference',1;
    IF @seq=1 SET @kind=@id;
    IF @seq=5 SET @view=@id;
    UPDATE @seed SET RowId=@id,TextId=@text WHERE Seq=@seq;
    SET @seq+=1;
END;

IF EXISTS(SELECT 1 FROM @seed s WHERE s.Seq BETWEEN 2 AND 4 AND
    (SELECT COUNT(*) FROM dbo.tb_Basc_OptionItem i WHERE i.KindId=@kind AND i.IsDeleted=0
        AND i.ItemCode COLLATE Latin1_General_100_BIN2=s.Code)<>1)
    THROW 51506,'Unexpected port type codes',1;
IF (SELECT COUNT(*) FROM dbo.tb_Auth_AppsMenu WHERE AppsId=@app AND RoutePath=@route AND IsDeleted=0)<>1
    OR NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_AppsMenu WHERE AppsId=@app AND ParentId=@parent AND CrudInfoId=@view
        AND MenuCode='bzss.cust-ports' AND RoutePath=@route AND IsHided=0 AND AllowAny=0 AND IsDeleted=0)
    THROW 51507,'Conflicting CustPort menu',1;

DECLARE @api TABLE(Seq int,Verb varchar(8),Act varchar(10),ApiPath varchar(100));
INSERT @api VALUES (5,'GET','query','/api/base/cust-port'),(5,'GET','query','/api/base/cust-port/{id}'),
    (6,'POST','create','/api/base/cust-port'),(7,'PUT','edit','/api/base/cust-port/{id}'),
    (8,'DELETE','delete','/api/base/cust-port/{id}');
IF EXISTS(SELECT 1 FROM @api r JOIN @seed s ON s.Seq=r.Seq
    JOIN dbo.tb_Auth_CrudItem i ON i.Method=r.Verb AND i.ApiPath=r.ApiPath AND i.IsDeleted=0
    JOIN dbo.tb_Auth_CrudInfo f ON f.Id=i.CrudInfoId AND f.AppsId=@app AND f.IsDeleted=0
    WHERE f.Id<>s.RowId OR i.[Action]<>r.Act)
    THROW 51508,'Conflicting CustPort API permissions',1;
INSERT dbo.tb_Auth_CrudItem(ParentId,CrudInfoId,Method,[Action],ApiPath,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT 0,s.RowId,r.Verb,r.Act,r.ApiPath,0,@uid,@nic,@now FROM @api r JOIN @seed s ON s.Seq=r.Seq
WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudItem i WHERE i.CrudInfoId=s.RowId
    AND i.Method=r.Verb AND i.ApiPath=r.ApiPath AND i.IsDeleted=0);

DECLARE @labels TABLE(Code varchar(50) PRIMARY KEY,Zh nvarchar(150),En nvarchar(200),Ar nvarchar(200));
INSERT @labels VALUES
('Title',N'清关口岸',N'Customs ports',N'منافذ التخليص الجمركي'),
('Manage',N'清关口岸管理',N'Manage customs ports',N'إدارة منافذ التخليص الجمركي'),
('Create',N'新增清关口岸',N'Add customs port',N'إضافة منفذ تخليص جمركي'),
('Edit',N'编辑清关口岸',N'Edit customs port',N'تعديل منفذ التخليص الجمركي'),
('num',N'编号',N'Number',N'الرقم'),
('code',N'编码',N'Code',N'الرمز'),
('names',N'口岸名称',N'Port name',N'اسم المنفذ'),
('countryId',N'所在国家',N'Country',N'الدولة'),
('portType',N'口岸类型',N'Port type',N'نوع المنفذ'),
('sortIndex',N'排序',N'Sort order',N'الترتيب'),
('contact',N'联系人',N'Contact person',N'جهة الاتصال'),
('phone',N'联系电话',N'Phone',N'رقم الهاتف'),
('address',N'联系地址',N'Address',N'العنوان'),
('isActived',N'启用',N'Enabled',N'مفعّل'),
('remark',N'备注',N'Remarks',N'ملاحظات'),
('AllTypes',N'全部类型',N'All types',N'كل الأنواع'),
('NoTypes',N'请先在选项管理中配置口岸类型',N'Configure port types in Options first.',N'يرجى إعداد أنواع المنافذ في إدارة الخيارات أولاً.'),
('InvalidType',N'请选择有效的口岸类型',N'Select a valid port type.',N'اختر نوع منفذ صالحًا.'),
('InvalidCountry',N'请选择有效的国家',N'Select a valid country.',N'اختر دولة صالحة.'),
('DuplicateCode',N'口岸编码已存在，请刷新后选择已有口岸',N'This port code already exists. Refresh and select the existing port.',N'رمز المنفذ موجود بالفعل. حدّث القائمة واختر المنفذ الموجود.'),
('InUse',N'该清关口岸已被授权码或提单引用，无法删除',N'This port is in use by an authorization code or a waybill and cannot be deleted.',N'لا يمكن حذف هذا المنفذ لارتباطه برمز تفويض أو بوليصة شحن.');
INSERT dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT @page,l.Code,l.Code,l.Zh,0,0,@uid,@nic,@now FROM @labels l
WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangText t WHERE t.AreaId=@page AND t.TextCode=l.Code AND t.IsDeleted=0);

WITH names AS (
    SELECT TextId,En,Ar FROM @seed
    UNION ALL
    SELECT t.Id,l.En,l.Ar FROM @labels l JOIN dbo.tb_Basc_LangText t
        ON t.AreaId=@page AND t.TextCode=l.Code AND t.IsDeleted=0
)
INSERT dbo.tb_Basc_LangTextItem(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT n.TextId,v.Lang,v.Val,0,@uid,@nic,@now FROM names n CROSS APPLY (VALUES(@en,n.En),(@ar,n.Ar)) v(Lang,Val)
WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangTextItem i WHERE i.LangTextId=n.TextId AND i.LanguageId=v.Lang AND i.IsDeleted=0);
COMMIT;
SELECT Code,RowId,TextId FROM @seed ORDER BY Seq;
