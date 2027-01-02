-- 在 LinkWinBase 执行。补充批量补译文案及编辑权限映射，保留现有译文和模块配置。
SET XACT_ABORT ON;
SET NOCOUNT ON;
IF DB_NAME()<>N'LinkWinBase' THROW 51000,'Expected LinkWinBase',1;
BEGIN TRY
    BEGIN TRAN;
    DECLARE @lock int;
    EXEC @lock=sys.sp_getapplock @Resource='LinkWin.LanguageAdmin',
        @LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=10000;
    IF @lock<0 THROW 51001,'Language configuration busy',1;
    DECLARE @creator int,@nick varchar(50),@now datetime=SYSUTCDATETIME(),
        @en int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='en' AND IsDeleted=0 AND IsActived=1),
        @ar int=(SELECT Id FROM dbo.tb_Basc_Language WHERE LangCode='ar' AND IsDeleted=0 AND IsActived=1);
    SELECT TOP 1 @creator=Id,@nick=NickName FROM dbo.tb_Auth_User WHERE IsAdmin=1 AND IsDeleted=0 ORDER BY Id;
    IF @nick IS NULL OR @en IS NULL OR @ar IS NULL
        THROW 51002,'Missing administrator or languages',1;

    DECLARE @areas TABLE(AreaCode varchar(50) PRIMARY KEY,Title nvarchar(50),AreaId int);
    INSERT @areas SELECT AreaCode,AreaName,Id FROM dbo.tb_Basc_LangArea
    WHERE AppsId=0 AND AreaCode='Page.LangItem' AND AreaType=1 AND IsDeleted=0;
    IF @@ROWCOUNT<>1 THROW 51003,'Expected Page.LangItem',1;

    DECLARE @edit int=(SELECT CrudInfoId FROM dbo.tb_Auth_CrudItem WITH(UPDLOCK,HOLDLOCK)
        WHERE Method='PUT' AND ApiPath='/api/basc/lang-item/{id}' AND IsDeleted=0);
    IF @edit IS NULL THROW 51004,'Missing language edit permission',1;
    DECLARE @path varchar(200)='/api/basc/lang-item/missing';
    IF EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudItem WHERE Method='PUT' AND ApiPath=@path AND IsDeleted=0 AND CrudInfoId<>@edit)
        THROW 51005,'Conflicting translation edit permission',1;
    IF NOT EXISTS(SELECT 1 FROM dbo.tb_Auth_CrudItem WHERE Method='PUT' AND ApiPath=@path AND IsDeleted=0)
        INSERT dbo.tb_Auth_CrudItem(CrudInfoId,ParentId,Method,[Action],ApiPath,IsDeleted,CreatorId,CreatorNic,CreateTime)
        VALUES(@edit,0,'PUT','edit',@path,0,@creator,@nick,@now);

    DECLARE @seed TABLE(AreaCode varchar(50),Code varchar(200),Zh nvarchar(250),En nvarchar(250),Ar nvarchar(250),PRIMARY KEY(AreaCode,Code));
    INSERT @seed VALUES
    ('Page.LangItem','Batch',N'批量补译',N'Fill missing translations',N'إكمال الترجمات الناقصة'),
    ('Page.LangItem','BatchHint',N'仅处理筛选结果中的缺失译文，每批最多 50 条。留空的条目不会保存。',N'Only filtered missing translations are included, up to 50 per batch. Blank entries are skipped.',N'تُعرض الترجمات الناقصة المصفاة فقط، بحد أقصى 50 لكل دفعة. لن تُحفظ الحقول الفارغة.'),
    ('Page.LangItem','Reuse',N'复用本地译文（{count}）',N'Reuse local translations ({count})',N'إعادة استخدام الترجمات المحلية ({count})'),
    ('Page.LangItem','ReuseHint',N'仅复用中文原文完全相同且译法唯一的本地译文，不覆盖已填写的内容。',N'Only unique local translations of exactly matching Chinese text are reused. Filled entries are preserved.',N'تُستخدم الترجمة المحلية الوحيدة للنص الصيني المطابق تمامًا دون تغيير الحقول المعبأة.'),
    ('Page.LangItem','Paste',N'批量粘贴',N'Paste translations',N'لصق الترجمات'),
    ('Page.LangItem','PasteHint',N'按下方空白项顺序粘贴 {count} 行，每行一条。',N'Paste {count} lines in the order of the empty fields below, one translation per line.',N'ألصق {count} سطرًا بترتيب الحقول الفارغة أدناه، ترجمة واحدة لكل سطر.'),
    ('Page.LangItem','ApplyPaste',N'填入空白项',N'Fill blank fields',N'ملء الحقول الفارغة'),
    ('Page.LangItem','InvalidPaste',N'请检查行数，每行须有译文且不超过 250 个字符。',N'Check the line count. Each line needs 1–250 characters.',N'تحقق من عدد الأسطر. يجب أن يحتوي كل سطر على 1 إلى 250 حرفًا.'),
    ('Page.LangItem','PreviewBatch',N'预览 {count} 条译文',N'Review {count} translations',N'معاينة {count} ترجمة'),
    ('Page.LangItem','ApproveBatch',N'确认保存 {count} 条',N'Confirm and save {count}',N'تأكيد وحفظ {count}'),
    ('Page.LangItem','DiscardBatch',N'放弃未保存的译文？',N'Discard unsaved translations?',N'تجاهل الترجمات غير المحفوظة؟'),
    ('Page.LangItem','PlaceholderMismatch',N'请保留原文中的全部占位符',N'Keep all original placeholders',N'احتفظ بجميع العناصر النائبة الأصلية'),
    ('Page.LangItem','BatchConflict',N'未能保存本批译文。请核对草稿，原文或译文有变更时请重新检查。',N'Batch not saved. Review your drafts and rerun checks if the source or translations changed.',N'لم تُحفظ الدفعة. راجع المسودات وأعد الفحص إذا تغير النص الأصلي أو الترجمات.'),
    ('Page.LangItem','Translation',N'译文',N'Translation',N'الترجمة');
    DECLARE @added int,@translated int;
    INSERT dbo.tb_Basc_LangItem(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT a.AreaId,s.Code,s.Code,s.Zh,0,0,@creator,@nick,@now FROM @seed s JOIN @areas a ON s.AreaCode=a.AreaCode
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangItem t WHERE t.AreaId=a.AreaId AND t.TextCode=s.Code AND t.IsDeleted=0);
    SET @added=@@ROWCOUNT;
    INSERT dbo.tb_Basc_LangText(LangItemId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
    SELECT t.Id,v.LanguageId,v.Val,0,@creator,@nick,@now FROM @seed s JOIN @areas a ON s.AreaCode=a.AreaCode
    JOIN dbo.tb_Basc_LangItem t ON t.AreaId=a.AreaId AND t.TextCode=s.Code AND t.IsDeleted=0 AND t.DefaultVal=s.Zh
    CROSS APPLY (VALUES (@en,s.En),(@ar,s.Ar)) v(LanguageId,Val)
    WHERE NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangText i WHERE i.LangItemId=t.Id AND i.LanguageId=v.LanguageId AND i.IsDeleted=0);
    SET @translated=@@ROWCOUNT;
    COMMIT;
    SELECT @added NewTexts,@translated NewTranslations;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK;
    THROW;
END CATCH;
