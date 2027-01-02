-- 派送路线内的第二个页签，共用路线菜单、查询及增改删权限。先部署 DlvRoute.sql。
USE LinkWinBase;
SET XACT_ABORT ON;
SET NOCOUNT ON;

BEGIN TRANSACTION;

DECLARE @app int = (SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode = 'BZSS' AND IsDeleted = 0);
IF @app IS NULL OR OBJECT_ID(N'LinkWinBzss.dbo.tb_Base_DlvStation', N'U') IS NULL
    THROW 51000, N'请先确认业务应用和派送站点表已就绪', 1;

IF OBJECT_ID(N'LinkWinBzss.dbo.tb_Base_CityStation',N'U') IS NULL
    OR OBJECT_ID(N'LinkWinBzss.dbo.tb_Base_DlvRoute',N'U') IS NULL
    OR NOT EXISTS (SELECT 1 FROM dbo.tb_Auth_AppsMenu WHERE AppsId=@app AND RoutePath='/base/dlv-route' AND IsDeleted=0)
    THROW 51002, N'请先部署派送路线和城市站点',1;

DECLARE @routes TABLE (CrudCode varchar(50), Verb varchar(10), Act varchar(20), ApiPath varchar(100));
INSERT @routes VALUES
    ('dlv-route.view',   'GET',    'query',  '/api/base/dlv-station'),
    ('dlv-route.view',   'GET',    'query',  '/api/base/dlv-station/{id}'),
    ('dlv-route.view', 'GET', 'query', '/api/base/dlv-station/routes'),
    ('dlv-route.view', 'GET', 'query', '/api/base/dlv-station/stations'),
    ('dlv-route.create', 'POST',   'create', '/api/base/dlv-station'),
    ('dlv-route.edit',   'PUT',    'edit',   '/api/base/dlv-station/{id}'),
    ('dlv-route.delete', 'DELETE', 'delete', '/api/base/dlv-station/{id}');

INSERT dbo.tb_Auth_CrudItem
    (CrudInfoId, ParentId, Method, [Action], ApiPath, IsDeleted, CreatorId, CreatorNic, CreateTime)
SELECT f.Id, 0, r.Verb, r.Act, r.ApiPath, 0, 0, 'System', SYSUTCDATETIME()
FROM @routes r
JOIN dbo.tb_Auth_CrudInfo f ON f.AppsId = @app AND f.CrudCode = r.CrudCode AND f.IsDeleted = 0
WHERE NOT EXISTS (
    SELECT 1 FROM dbo.tb_Auth_CrudItem i WITH (UPDLOCK, HOLDLOCK)
    WHERE i.CrudInfoId = f.Id AND i.Method = r.Verb AND i.ApiPath = r.ApiPath AND i.IsDeleted = 0
);

IF EXISTS (
    SELECT 1 FROM @routes r
    LEFT JOIN (
        SELECT f.CrudCode, i.Method, i.ApiPath, i.[Action]
        FROM dbo.tb_Auth_CrudItem i
        JOIN dbo.tb_Auth_CrudInfo f ON f.Id = i.CrudInfoId AND f.AppsId = @app AND f.IsDeleted = 0
        WHERE i.IsDeleted = 0
    ) m ON m.Method = r.Verb AND m.ApiPath = r.ApiPath
    GROUP BY r.Verb, r.ApiPath, r.CrudCode, r.Act
    HAVING COUNT(m.CrudCode) <> 1 OR MAX(m.CrudCode) <> r.CrudCode OR MAX(m.[Action]) <> r.Act
)
    THROW 51001, N'派送路线权限缺失或存在冲突，已取消迁移', 1;


DECLARE @lock int;
EXEC @lock=sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',@LockMode='Exclusive',
    @LockOwner='Transaction',@LockTimeout=10000;
IF @lock<0 THROW 51003, N'语言资源繁忙，请重试',1;
DECLARE @en int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='en' AND IsDeleted=0),
    @ar int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='ar' AND IsDeleted=0),
    @uid int=0,@nic nvarchar(50)=N'System',@now datetime=SYSUTCDATETIME();
IF @en IS NULL OR @ar IS NULL THROW 51004, N'缺少英语或阿拉伯语配置',1;
IF NOT EXISTS (SELECT 1 FROM dbo.tb_Basc_LangArea
    WHERE AppsId=@app AND AreaCode='Page.DlvStation' AND IsDeleted=0)
    INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    VALUES(@app,0,1,'Page.DlvStation',N'派送站点',51,0,@uid,@nic,@now);
DECLARE @page int=(SELECT Id FROM dbo.tb_Basc_LangArea
    WHERE AppsId=@app AND AreaType=1 AND AreaCode='Page.DlvStation' AND IsDeleted=0);
IF @page IS NULL THROW 51005,N'派送站点语言区域异常',1;

IF NOT EXISTS (SELECT 1 FROM dbo.tb_Basc_LangArea
    WHERE AppsId=@app AND AreaCode='Base.DlvStation' AND IsDeleted=0)
    INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    VALUES(@app,0,2,'Base.DlvStation',N'派送站点',51,0,@uid,@nic,@now);
DECLARE @backend int=(SELECT Id FROM dbo.tb_Basc_LangArea
    WHERE AppsId=@app AND AreaType=2 AND AreaCode='Base.DlvStation' AND IsDeleted=0);
IF @backend IS NULL THROW 51006,N'派送站点后台语言区域异常',1;

DECLARE @labels TABLE(Code varchar(50) PRIMARY KEY,Zh nvarchar(150),En nvarchar(200),Ar nvarchar(200));
INSERT @labels VALUES
('Title',N'派送站点',N'Delivery stops',N'محطات التوصيل'),
('Manage',N'派送站点管理',N'Manage delivery stops',N'إدارة محطات التوصيل'),
('Create',N'新增派送站点',N'Add delivery stop',N'إضافة محطة توصيل'),
('Edit',N'编辑派送站点',N'Edit delivery stop',N'تعديل محطة توصيل'),
('dlvRouteId',N'派送路线',N'Delivery route',N'مسار التوصيل'),
('cityStationId',N'城市站点',N'City station',N'محطة المدينة'),
('sortIndex',N'排序',N'Sort order',N'الترتيب'),
('isActived',N'启用',N'Enabled',N'مفعّل'),
('remark',N'备注',N'Remarks',N'ملاحظات'),
('AllRoutes',N'全部路线',N'All routes',N'كل المسارات'),
('RouteSearch',N'搜索路线名称或编码',N'Search by route name or code',N'ابحث باسم المسار أو رمزه'),
('StationSearch',N'搜索站点名称',N'Search stations',N'ابحث باسم المحطة'),
('ChooseRoute',N'请先选择派送路线',N'Select a route first',N'اختر مسار التوصيل أولاً'),
('NoRoutes',N'暂无启用的路线，请先在「派送路线」中新增或启用路线。',N'Add or enable a route in Delivery routes first.',N'أضف مسارًا أو فعّله أولاً في مسارات التوصيل.'),
('NoStations',N'路线所在国家暂无可用站点，请先在「城市信息 → 城市站点」中新增或启用站点。',N'No stations in this country. Add or enable one in Cities → City stations.',N'لا توجد محطات متاحة في هذه الدولة. أضف محطة أو فعّلها في المدن ← محطات المدينة.'),
('InvalidRoute',N'请选择有效的派送路线',N'Select an enabled delivery route.',N'اختر مسار توصيل مفعّلاً.'),
('InvalidStation',N'请选择路线所在国家已启用的城市站点',N'Select an enabled station in the same country as the route.',N'اختر محطة مفعّلة في دولة المسار.'),
('Duplicate',N'该路线已关联此站点',N'This station is already on this route.',N'هذه المحطة مرتبطة بهذا المسار بالفعل.'),
('RouteInUse',N'该路线已关联派送站点，不能删除、停用或更换国家',N'Remove the delivery stops before deleting or disabling this route or changing its country.',N'أزل محطات التوصيل قبل حذف المسار أو تعطيله أو تغيير الدولة.'),
('StationInUse',N'该城市站点已关联派送路线，不能删除、停用或更换城市',N'Remove this station from its delivery routes before deleting it, disabling it or changing its city.',N'أزل المحطة من مسارات التوصيل قبل حذفها أو تعطيلها أو تغيير مدينتها.');

DECLARE @targets TABLE (AreaId int, Code varchar(50), PRIMARY KEY (AreaId,Code));
INSERT @targets SELECT @page,Code FROM @labels WHERE Code NOT IN ('Duplicate','RouteInUse','StationInUse')
    UNION ALL SELECT @backend,Code FROM @labels WHERE Code IN ('InvalidRoute','InvalidStation','Duplicate','RouteInUse','StationInUse');

INSERT dbo.tb_Basc_LangItem(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT a.AreaId,l.Code,l.Code,l.Zh,0,0,@uid,@nic,@now FROM @targets a JOIN @labels l ON l.Code=a.Code
WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangItem t WHERE t.AreaId=a.AreaId AND t.TextCode=a.Code AND t.IsDeleted=0);

INSERT dbo.tb_Basc_LangText(LangItemId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
SELECT t.Id,v.Lang,v.Val,0,@uid,@nic,@now FROM @targets a JOIN @labels l ON l.Code=a.Code
JOIN dbo.tb_Basc_LangItem t ON t.AreaId=a.AreaId AND t.TextCode=a.Code AND t.IsDeleted=0 AND t.DefaultVal=l.Zh
CROSS APPLY (VALUES(@en,l.En),(@ar,l.Ar)) v(Lang,Val)
WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangText i WHERE i.LangItemId=t.Id AND i.LanguageId=v.Lang AND i.IsDeleted=0);
COMMIT TRANSACTION;
