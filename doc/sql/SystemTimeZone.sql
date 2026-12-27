-- LinkWinBase。先执行本脚本，再更新 Base 服务。已有偏好和人工维护的名称不覆盖。
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME() <> 'LinkWinBase' THROW 50000, 'Expected LinkWinBase', 1;
BEGIN TRY
    BEGIN TRANSACTION;
    DECLARE @lock int;
    EXEC @lock=sys.sp_getapplock @Resource='LinkWin.SystemTimeZone', @LockMode='Exclusive', @LockOwner='Transaction', @LockTimeout=10000;
    IF @lock<0 THROW 50001, 'Time zone migration lock failed', 1;
    IF COL_LENGTH('dbo.tb_Auth_User','TimeZone') IS NULL
        ALTER TABLE dbo.tb_Auth_User ADD [TimeZone] varchar(100) NULL;
    IF NOT EXISTS (SELECT 1 FROM sys.columns WHERE object_id=OBJECT_ID('dbo.tb_Auth_User') AND name='TimeZone'
            AND system_type_id=TYPE_ID('varchar') AND max_length=100 AND is_nullable=1)
        THROW 50002, 'Unexpected TimeZone column definition', 1;

    DECLARE @kindArea int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaCode='Basc.OptionKind' AND AreaType=3 AND IsDeleted=0),
            @itemArea int=(SELECT Id FROM dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaCode='Basc.OptionItem' AND AreaType=3 AND IsDeleted=0);
    IF @kindArea IS NULL OR @itemArea IS NULL THROW 50003, 'Run the option language migrations first', 1;
    DECLARE @seed table (Seq int PRIMARY KEY, Code varchar(100), Zh nvarchar(100), En nvarchar(100), Ar nvarchar(100));
    INSERT @seed VALUES
        (0,'TimeZone',N'系统时区',N'System time zone',N'المنطقة الزمنية للنظام'),
        (1,'UTC',N'协调世界时',N'Coordinated Universal Time',N'التوقيت العالمي المنسق'),
        (2,'Asia/Shanghai',N'中国 · 北京',N'China · Beijing',N'الصين · بكين'),
        (3,'Asia/Riyadh',N'沙特 · 利雅得',N'Saudi Arabia · Riyadh',N'السعودية · الرياض'),
        (4,'Asia/Dubai',N'阿联酋 · 迪拜',N'UAE · Dubai',N'الإمارات · دبي'),
        (5,'Europe/London',N'英国 · 伦敦',N'United Kingdom · London',N'المملكة المتحدة · لندن'),
        (6,'America/New_York',N'美国 · 纽约',N'United States · New York',N'الولايات المتحدة · نيويورك');
    DECLARE @now datetime=GETUTCDATE(), @seq int=0, @kind int, @text int, @area int, @code varchar(100), @textCode varchar(100);
    WHILE @seq<=6
    BEGIN
        SELECT @code=Code FROM @seed WHERE Seq=@seq;
        SET @area=IIF(@seq=0,@kindArea,@itemArea);
        SET @textCode=IIF(@seq=0,'TimeZone','TimeZone.'+REPLACE(@code,'/','.'));
        SET @text=NULL;
        IF @seq=0
            SELECT @kind=Id,@text=NameLtId FROM dbo.tb_Basc_OptionKind WITH(UPDLOCK,HOLDLOCK) WHERE AppsId=0 AND KindCode=@code AND IsDeleted=0;
        ELSE
            SELECT @text=NameLtId FROM dbo.tb_Basc_OptionItem WITH(UPDLOCK,HOLDLOCK) WHERE KindId=@kind AND ItemCode=@code AND IsDeleted=0;
        IF @text IS NULL
        BEGIN
            INSERT dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
                SELECT @area,@textCode,@code,Zh,Seq,0,0,'system',@now FROM @seed WHERE Seq=@seq;
            SET @text=SCOPE_IDENTITY();
            IF @seq=0
            BEGIN
                INSERT dbo.tb_Basc_OptionKind(AppsId,KindCode,NameLtId,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
                    VALUES(0,@code,@text,1,0,0,'system',@now);
                SET @kind=SCOPE_IDENTITY();
            END
            ELSE
                INSERT dbo.tb_Basc_OptionItem(KindId,ItemCode,NameLtId,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
                    VALUES(@kind,@code,@text,@seq,0,0,'system',@now);
        END
        IF NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangText WHERE Id=@text AND AreaId=@area AND IsDeleted=0)
            THROW 50004, 'Invalid existing option language mapping', 1;
        INSERT dbo.tb_Basc_LangTextItem(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
            SELECT @text,l.Id,CASE l.LangCode WHEN 'zh' THEN s.Zh WHEN 'en' THEN s.En ELSE s.Ar END,0,0,'system',@now
            FROM @seed s CROSS JOIN dbo.tb_Basc_Language l
            WHERE s.Seq=@seq AND l.IsDeleted=0 AND l.LangCode IN ('zh','en','ar')
              AND NOT EXISTS(SELECT 1 FROM dbo.tb_Basc_LangTextItem WHERE LangTextId=@text AND LanguageId=l.Id AND IsDeleted=0);
        SET @seq+=1;
    END
    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT>0 ROLLBACK TRANSACTION;
    THROW;
END CATCH;
