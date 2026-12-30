-- LinkWinBase：定义菜单按功能继承原产品服务附件角色。重跑不会恢复后续撤销的授权。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME()<>'LinkWinBase' THROW 51660,'Expected LinkWinBase',1;
BEGIN TRY
    BEGIN TRAN;
    DECLARE @app int=(SELECT Id FROM dbo.tb_Auth_AppsInfo WHERE AppsCode='BZSS' AND IsDeleted=0),
        @now datetime=GETUTCDATE(),@nic varchar(50)='Serv5AttnMigration',
        @en int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='en' AND IsDeleted=0),
        @ar int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='ar' AND IsDeleted=0);
    DECLARE @old int=(SELECT Id FROM dbo.tb_Auth_AppsMenu WITH(UPDLOCK,HOLDLOCK) WHERE AppsId=@app AND MenuCode='bzss.serv-attns' AND IsDeleted=0);
    IF @old IS NULL OR @en IS NULL OR @ar IS NULL THROW 51661,'Missing app, menu or language',1;
    UPDATE dbo.tb_Basc_LangArea SET AreaCode='Base.Serv5Attn',AreaName=N'业务附件定义'
        WHERE AppsId=@app AND AreaCode='Base.Serv4ItemAttn' AND IsDeleted=0;
    IF NOT EXISTS (SELECT 1 FROM dbo.tb_Basc_LangArea WHERE AreaCode='Base.Serv5Attn' AND AppsId=@app AND IsDeleted=0)
        THROW 51662,'Missing definition language area',1;
    DECLARE @menu int=(SELECT Id FROM dbo.tb_Auth_AppsMenu WHERE AppsId=@app AND MenuCode='bzss.serv5-attns' AND IsDeleted=0);
    DECLARE @lt int,@area int,@key varchar(60),@zh nvarchar(100),@english nvarchar(150),@arabic nvarchar(150);
    IF @menu IS NULL
    BEGIN
        IF EXISTS (SELECT 1 FROM dbo.tb_Auth_CrudInfo WHERE AppsId=@app AND CrudCode LIKE 'serv5-attn.%' AND IsDeleted=0)
            THROW 51663,'Unexpected existing permissions',1;
        DECLARE @rights TABLE (op varchar(10),seq int,zh nvarchar(20),en nvarchar(25),ar nvarchar(25),oldId int,newId int);
        INSERT @rights(op,seq,zh,en,ar) VALUES ('view',1,N'查询','View',N'عرض'),('create',2,N'新增','Create',N'إضافة'),
            ('edit',3,N'编辑','Edit',N'تعديل'),('delete',4,N'删除','Delete',N'حذف');
        UPDATE r SET oldId=c.Id FROM @rights r JOIN dbo.tb_Auth_CrudInfo c
            ON c.AppsId=@app AND c.CrudCode='service-attn.'+r.op AND c.IsDeleted=0;
        IF EXISTS (SELECT 1 FROM @rights WHERE oldId IS NULL) THROW 51664,'Missing source permissions',1;
        DECLARE @parent int=0,@oldId int,@newId int,@i int=1;
        WHILE @i<=4
        BEGIN
            SELECT @oldId=oldId,@key='serv5-attn.'+op,@zh=N'BZSS · '+zh+N'业务附件定义',
                @english=N'BZSS · '+en+' business attachment definitions',@arabic=N'BZSS · '+ar+N' تعريفات مرفقات الأعمال'
                FROM @rights WHERE seq=@i;
            SELECT @area=t.AreaId FROM dbo.tb_Auth_CrudInfo c JOIN dbo.tb_Basc_LangText t ON t.Id=c.NameLtId WHERE c.Id=@oldId;
            INSERT dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
            VALUES(@area,CONCAT('Pending.',NEWID()),@key,@zh,@i,0,0,@nic,@now);
            SET @lt=SCOPE_IDENTITY();
            INSERT dbo.tb_Auth_CrudInfo(AppsId,ParentId,NameLtId,CrudCode,CrudType,DataInfoId,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
            VALUES(@app,@parent,@lt,@key,IIF(@i=1,2,3),0,@i,0,0,@nic,@now);
            SET @newId=SCOPE_IDENTITY();
            IF @i=1 SET @parent=@newId;
            UPDATE @rights SET newId=@newId WHERE seq=@i;
            UPDATE dbo.tb_Basc_LangText SET TextCode=CONCAT('Name.',@newId) WHERE Id=@lt;
            INSERT dbo.tb_Basc_LangTextItem(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
            VALUES(@lt,@en,@english,0,0,@nic,@now),(@lt,@ar,@arabic,0,0,@nic,@now);
            SET @i+=1;
        END;
        INSERT dbo.tb_Auth_CrudItem(CrudInfoId,ParentId,Method,[Action],ApiPath,IsDeleted,CreatorId,CreatorNic,CreateTime)
        SELECT r.newId,0,i.Method,i.[Action],REPLACE(i.ApiPath,'serv4-item-attn','serv5-attn'),0,0,@nic,@now
        FROM @rights r JOIN dbo.tb_Auth_CrudItem i ON i.CrudInfoId=r.oldId AND i.IsDeleted=0
        WHERE i.ApiPath IN ('/api/base/serv4-item-attn','/api/base/serv4-item-attn/{id}');
        IF @@ROWCOUNT<>5 THROW 51665,'Unexpected number of permission routes',1;
        INSERT dbo.tb_Auth_CrudRoleCrud(CrudRoleId,CrudInfoId,IsDeleted,CreatorId,CreatorNic,CreateTime)
        SELECT DISTINCT g.CrudRoleId,r.newId,0,0,@nic,@now FROM @rights r JOIN dbo.tb_Auth_CrudRoleCrud g
            ON g.CrudInfoId=r.oldId AND g.IsDeleted=0;
        SELECT @area=t.AreaId FROM dbo.tb_Auth_AppsMenu m JOIN dbo.tb_Basc_LangText t ON t.Id=m.NameLtId WHERE m.Id=@old;
        INSERT dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
        VALUES(@area,CONCAT('Pending.',NEWID()),'bzss.serv5-attns',N'业务附件定义',44,0,0,@nic,@now);
        SET @lt=SCOPE_IDENTITY();
        INSERT dbo.tb_Auth_AppsMenu(AppsId,ParentId,CrudInfoId,MenuCode,MenuType,IconName,RoutePath,OpenType,SortIndex,IsHided,AllowAny,
            IsDeleted,CreatorId,CreatorNic,CreateTime,NameLtId)
        SELECT @app,ParentId,@parent,'bzss.serv5-attns',MenuType,'PaperClipOutlined','/base/serv5-attn',OpenType,44,0,0,
            0,0,@nic,@now,@lt FROM dbo.tb_Auth_AppsMenu WHERE Id=@old;
        SET @menu=SCOPE_IDENTITY();
        UPDATE dbo.tb_Basc_LangText SET TextCode=CONCAT('Name.',@menu) WHERE Id=@lt;
        INSERT dbo.tb_Basc_LangTextItem(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
        VALUES(@lt,@en,N'Business attachment definitions',0,0,@nic,@now),(@lt,@ar,N'تعريفات مرفقات الأعمال',0,0,@nic,@now);
    END;
    IF NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaCode='Page.Serv5Attn' AND IsDeleted=0)
        INSERT dbo.tb_Basc_LangArea(AppsId,ParentId,AreaType,AreaCode,AreaName,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
        VALUES(0,0,1,'Page.Serv5Attn',N'业务附件定义页面',0,0,0,@nic,@now);
    DECLARE @texts TABLE(area varchar(50),code varchar(40),zh nvarchar(90),en nvarchar(100),ar nvarchar(100));
    INSERT @texts VALUES
        ('Page.Serv5Attn','Title',N'业务附件定义',N'Business attachment definitions',N'تعريفات مرفقات الأعمال'),
        ('Page.Serv5Attn','servKindId',N'业务类型',N'Business type',N'نوع النشاط'),
        ('Page.Serv5Attn','attnType',N'附件编码',N'Attachment code',N'رمز المرفق'),
        ('Page.Serv5Attn','names',N'附件名称',N'Attachment name',N'اسم المرفق'),
        ('Page.Serv5Attn','fileType',N'文件类型',N'File type',N'نوع الملف'),
        ('Page.Serv5Attn','sortIndex',N'排序',N'Order',N'الترتيب'),
        ('Page.Serv5Attn','neExtract',N'提取内容',N'Extract content',N'استخراج المحتوى'),
        ('Page.Serv5Attn','ocrAction',N'识别分类编码',N'OCR category code',N'رمز فئة التعرف'),
        ('Page.Serv5Attn','isActived',N'启用',N'Enabled',N'مفعّل'),
        ('Page.Serv5Attn','remark',N'备注',N'Remarks',N'ملاحظات'),
        ('Page.Serv4ItemAttn','servTypeId',N'业务子类',N'Business subtype',N'النوع الفرعي للنشاط'),
        ('Page.Serv4ItemAttn','servAttnId',N'业务附件',N'Business attachment',N'مرفق النشاط'),
        ('Page.Serv4ItemAttn','General',N'通用',N'General',N'عام'),
        ('Page.Serv4ItemAttn','servStatusId',N'上传状态',N'Upload stage',N'مرحلة الرفع');
    INSERT dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT a.Id,d.code,d.code,d.zh,0,0,0,@nic,@now FROM @texts d JOIN dbo.tb_Basc_LangArea a
        ON a.AreaCode=d.area AND a.AppsId=0 AND a.IsDeleted=0 WHERE NOT EXISTS
        (SELECT 1 FROM dbo.tb_Basc_LangText t WHERE t.AreaId=a.Id AND t.TextCode=d.code AND t.IsDeleted=0);
    INSERT dbo.tb_Basc_LangTextItem(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT t.Id,v.lang,v.val,0,0,@nic,@now FROM @texts d JOIN dbo.tb_Basc_LangArea a
        ON a.AreaCode=d.area AND a.AppsId=0 AND a.IsDeleted=0 JOIN dbo.tb_Basc_LangText t
        ON t.AreaId=a.Id AND t.TextCode=d.code AND t.IsDeleted=0 CROSS APPLY (VALUES(@en,d.en),(@ar,d.ar))v(lang,val)
        WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangTextItem i WHERE i.LangTextId=t.Id AND i.LanguageId=v.lang AND i.IsDeleted=0);
    COMMIT;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
