-- 在 LinkWinBzss 开发库执行，要求同实例的 LinkWinBase 已配置基础资料和卸货港口。
-- 仅扩展中文名称列并登记派送路线，保留已有译文和角色授权。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME()<>N'LinkWinBzss' THROW 51500,'Expected LinkWinBzss',1;
BEGIN TRAN;
IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id=OBJECT_ID('dbo.tb_Base_DlvRoute','U')
    AND name='NameLtCn' AND TYPE_NAME(user_type_id)='varchar' AND max_length IN (50,250) AND is_nullable=0)
    ALTER TABLE dbo.tb_Base_DlvRoute ALTER COLUMN NameLtCn nvarchar(250) COLLATE Chinese_PRC_CI_AS NOT NULL;
IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id=OBJECT_ID('dbo.tb_Base_DlvRoute','U')
    AND name='NameLtCn' AND TYPE_NAME(user_type_id)='nvarchar' AND max_length=500 AND is_nullable=0)
    THROW 51509,'Unexpected tb_Base_DlvRoute.NameLtCn schema',1;

USE LinkWinBase;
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

IF NOT EXISTS (SELECT 1 FROM dbo.tb_Auth_AppsMenu WHERE AppsId=@app AND ParentId=@parent
    AND MenuCode='bzss.pod-ports' AND IsDeleted=0 AND SortIndex<50)
    THROW 51506,'Check the port of discharge menu and its sort order',1;

INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT @app,0,v.Kind,v.Code,N'派送路线',50,0,@uid,@nic,@now
FROM (VALUES (3,'Base.DlvRoute'),(1,'Page.DlvRoute')) v(Kind,Code)
WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea WHERE AppsId=@app AND AreaCode=v.Code AND IsDeleted=0);
DECLARE @page int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=@app AND AreaType=1 AND AreaCode='Page.DlvRoute' AND IsDeleted=0);
IF @page IS NULL OR NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea WHERE AppsId=@app AND AreaType=3 AND AreaCode='Base.DlvRoute' AND IsDeleted=0)
    THROW 51503,'Unexpected DlvRoute language area',1;

-- 名称按业务主键生成 Name.{Id}，与应用的多语言写入逻辑保持一致。
DECLARE @seed TABLE(Seq int PRIMARY KEY,Area varchar(50),Code varchar(50),SortIndex int,
    Zh nvarchar(100),En nvarchar(150),Ar nvarchar(150),RowId int,TextId int);
INSERT @seed(Seq,Area,Code,SortIndex,Zh,En,Ar) VALUES
(1,'Auth.CrudInfo','dlv-route.view',1,N'BZSS · 查询派送路线',N'BZSS · View delivery routes',N'BZSS · عرض مسارات التوصيل'),
(2,'Auth.CrudInfo','dlv-route.create',2,N'BZSS · 新增派送路线',N'BZSS · Add delivery routes',N'BZSS · إضافة مسارات التوصيل'),
(3,'Auth.CrudInfo','dlv-route.edit',3,N'BZSS · 编辑派送路线',N'BZSS · Edit delivery routes',N'BZSS · تعديل مسارات التوصيل'),
(4,'Auth.CrudInfo','dlv-route.delete',4,N'BZSS · 删除派送路线',N'BZSS · Delete delivery routes',N'BZSS · حذف مسارات التوصيل'),
(5,'Auth.AppsMenu','bzss.dlv-routes',50,N'派送路线',N'Delivery routes',N'مسارات التوصيل');

DECLARE @seq int=1,@area int,@code varchar(50),@sort int,@zh nvarchar(100),
    @id int,@text int,@view int,@route varchar(80)='/base/dlv-route';
WHILE @seq<=5
BEGIN
    SELECT @area=NULL,@id=NULL,@text=NULL;
    SELECT @code=s.Code,@sort=s.SortIndex,@zh=s.Zh,@area=a.Id FROM @seed s
    JOIN dbo.tb_Basc_LangArea a ON a.AppsId=0 AND a.AreaType=3 AND a.AreaCode=s.Area AND a.IsDeleted=0
    WHERE s.Seq=@seq;
    IF @area IS NULL THROW 51504,'Missing shared data language area',1;
    IF @seq<=4
        SELECT @id=Id,@text=NameLtId FROM dbo.tb_Auth_CrudInfo WITH(UPDLOCK,HOLDLOCK)
        WHERE AppsId=@app AND CrudCode=@code AND IsDeleted=0;
    ELSE
        SELECT @id=Id,@text=NameLtId FROM dbo.tb_Auth_AppsMenu WITH(UPDLOCK,HOLDLOCK)
        WHERE AppsId=@app AND MenuCode=@code AND IsDeleted=0;
    IF @id IS NULL
    BEGIN
        INSERT dbo.tb_Basc_LangItem(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
        VALUES(@area,CONCAT('Pending.',NEWID()),@code,@zh,@sort,0,@uid,@nic,@now);
        SET @text=SCOPE_IDENTITY();
        IF @seq<=4
            INSERT dbo.tb_Auth_CrudInfo(AppsId,ParentId,CrudCode,NameLtId,NameLtCn,CrudType,DataInfoId,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
            VALUES(@app,IIF(@seq=1,0,@view),@code,@text,@zh,IIF(@seq=1,2,3),0,@sort,0,@uid,@nic,@now);
        ELSE
            INSERT dbo.tb_Auth_AppsMenu(AppsId,ParentId,CrudInfoId,MenuCode,NameLtId,NameLtCn,MenuType,IconName,RoutePath,
                SortIndex,IsHided,AllowAny,IsDeleted,CreatorId,CreatorNic,CreateTime)
            VALUES(@app,@parent,@view,@code,@text,@zh,'menu','TruckOutlined',@route,@sort,0,0,0,@uid,@nic,@now);
        SET @id=SCOPE_IDENTITY();
        UPDATE dbo.tb_Basc_LangItem SET TextCode=CONCAT('Name.',@id) WHERE Id=@text;
    END;
    IF NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangItem WHERE Id=@text AND AreaId=@area AND IsDeleted=0)
        THROW 51505,'Unexpected language reference',1;
    IF @seq=1 SET @view=@id;
    UPDATE @seed SET RowId=@id,TextId=@text WHERE Seq=@seq;
    SET @seq+=1;
END;

IF (SELECT COUNT(*) FROM dbo.tb_Auth_AppsMenu WHERE AppsId=@app AND RoutePath=@route AND IsDeleted=0)<>1
    OR NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_AppsMenu WHERE AppsId=@app AND ParentId=@parent AND CrudInfoId=@view
        AND MenuCode='bzss.dlv-routes' AND RoutePath=@route AND IsHided=0 AND AllowAny=0 AND IsDeleted=0)
    THROW 51507,'Conflicting DlvRoute menu',1;

DECLARE @api TABLE(Seq int,Verb varchar(8),Act varchar(10),ApiPath varchar(100));
INSERT @api VALUES (1,'GET','query','/api/base/dlv-route'),(1,'GET','query','/api/base/dlv-route/{id}'),
    (1,'GET','query','/api/base/dlv-route/ports'),
    (2,'POST','create','/api/base/dlv-route'),(3,'PUT','edit','/api/base/dlv-route/{id}'),
    (4,'DELETE','delete','/api/base/dlv-route/{id}');
IF EXISTS(SELECT 1 FROM @api r JOIN @seed s ON s.Seq=r.Seq
    JOIN dbo.tb_Auth_CrudItem i ON i.Method=r.Verb AND i.ApiPath=r.ApiPath AND i.IsDeleted=0
    JOIN dbo.tb_Auth_CrudInfo f ON f.Id=i.CrudInfoId AND f.AppsId=@app AND f.IsDeleted=0
    WHERE f.Id<>s.RowId OR i.[Action]<>r.Act)
    THROW 51508,'Conflicting DlvRoute API permissions',1;
INSERT dbo.tb_Auth_CrudItem(ParentId,CrudInfoId,Method,[Action],ApiPath,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT 0,s.RowId,r.Verb,r.Act,r.ApiPath,0,@uid,@nic,@now FROM @api r JOIN @seed s ON s.Seq=r.Seq
WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudItem i WHERE i.CrudInfoId=s.RowId
    AND i.Method=r.Verb AND i.ApiPath=r.ApiPath AND i.IsDeleted=0);

DECLARE @labels TABLE(Code varchar(50) PRIMARY KEY,Zh nvarchar(150),En nvarchar(200),Ar nvarchar(200));
INSERT @labels VALUES
('Title',N'派送路线',N'Delivery routes',N'مسارات التوصيل'),
('Manage',N'派送路线管理',N'Manage delivery routes',N'إدارة مسارات التوصيل'),
('Create',N'新增派送路线',N'Add delivery route',N'إضافة مسار توصيل'),
('Edit',N'编辑派送路线',N'Edit delivery route',N'تعديل مسار التوصيل'),
('code',N'路线编码',N'Route code',N'رمز المسار'),
('names',N'路线名称',N'Route name',N'اسم المسار'),
('countryId',N'所在国家',N'Country',N'الدولة'),
('podPortId',N'卸货港口',N'Port of discharge',N'ميناء التفريغ'),
('destCityId',N'目的城市',N'Destination city',N'مدينة الوجهة'),
('sortIndex',N'排序',N'Sort order',N'الترتيب'),
('isActived',N'启用',N'Enabled',N'مفعّل'),
('remark',N'备注',N'Remarks',N'ملاحظات'),
('AllCountries',N'全部国家',N'All countries',N'كل الدول'),
('PortSearch',N'搜索港口名称或编码',N'Search by port name or code',N'ابحث باسم الميناء أو رمزه'),
('NoPorts',N'该国家暂无可用港口，请先在「卸货港口」中新增或启用港口。',N'No ports available for this country. Add or enable a port in Ports of discharge.',N'لا توجد موانئ متاحة لهذه الدولة. أضف ميناءً أو فعّله في موانئ التفريغ.'),
('InvalidPort',N'请选择该国家下已启用的卸货港口',N'Select an enabled port in this country.',N'اختر ميناء تفريغ مفعّلاً في هذه الدولة.'),
('InvalidCity',N'请选择该国家下的有效目的城市',N'Select a destination city in this country.',N'اختر مدينة وجهة في هذه الدولة.'),
('InvalidCountry',N'请选择有效的国家',N'Select a valid country.',N'اختر دولة صالحة.'),
('DuplicateCode',N'路线编码已存在，请使用其他编码',N'This route code already exists. Use a different code.',N'رمز المسار موجود بالفعل. استخدم رمزًا آخر.'),
('InvalidCode',N'路线编码超过 50 字节或含不支持的字符',N'The route code exceeds 50 bytes or contains unsupported characters.',N'يتجاوز رمز المسار 50 بايت أو يحتوي على أحرف غير مدعومة.'),
('PortInUse',N'该卸货港口已被派送路线引用，不能删除、停用或更换国家',N'A delivery route uses this port. You cannot delete it, disable it or change its country.',N'لا يمكن حذف ميناء التفريغ أو تعطيله أو تغيير دولته لأنه مستخدم في مسار توصيل.');
INSERT dbo.tb_Basc_LangItem(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT @page,l.Code,l.Code,l.Zh,0,0,@uid,@nic,@now FROM @labels l
WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangItem t WHERE t.AreaId=@page AND t.TextCode=l.Code AND t.IsDeleted=0);

WITH names AS (
    SELECT TextId,En,Ar FROM @seed
    UNION ALL
    SELECT t.Id,l.En,l.Ar FROM @labels l JOIN dbo.tb_Basc_LangItem t
        ON t.AreaId=@page AND t.TextCode=l.Code AND t.IsDeleted=0
)
INSERT dbo.tb_Basc_LangText(LangItemId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT n.TextId,v.Lang,v.Val,0,@uid,@nic,@now FROM names n CROSS APPLY (VALUES(@en,n.En),(@ar,n.Ar)) v(Lang,Val)
WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangText i WHERE i.LangItemId=n.TextId AND i.LanguageId=v.Lang AND i.IsDeleted=0);
COMMIT;
SELECT Code,RowId,TextId FROM @seed ORDER BY Seq;
