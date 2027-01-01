using LinkWin.Dtos.Docs.OcrAi;
using LinkWin.Repository;
using Microsoft.Extensions.DependencyInjection;

namespace LinkWin.Repo.Docs.OcrAi;

public sealed class ProfileRepository([FromKeyedServices(DbKeys.Docs)] IFreeSql db) : IProfileRepository
{
    public async Task<string?> CompletedBill(int id, CancellationToken ct) =>
        (await db.Ado.QueryAsync<string>("""
            SELECT ResultJson FROM dbo.tb_OcrAi_Recognition
            WHERE Id=@id AND AttnType='BL' AND Statusi IN (2,4) AND InvalidatedAt IS NULL
              AND (OcrAction IS NULL OR OcrAction='BL')
            """, new { id }, ct)).SingleOrDefault();

    public Task<List<ProfileDto>> CarrierProfiles(CancellationToken ct) =>
        db.Ado.QueryAsync<ProfileDto>("""
            SELECT p.ProfileCode,p.OcrAction,p.ActionCode,p.IsDefault,p.IsActive,p.MatchRule,p.ModelCode,p.OcrPrompt,p.OcrCheckRule
            FROM dbo.tb_OcrAi_Profile p WHERE p.OcrAction='BL' AND p.ActionCode='BL'
              AND NOT EXISTS(SELECT 1 FROM dbo.tb_OcrAi_Profile v WHERE v.ProfileCode=p.ProfileCode AND v.Version>p.Version)
            """, new { }, ct);

    private const string Source = """
        FROM dbo.tb_OcrAi_Profile p
        JOIN LinkWinBase.dbo.tb_Basc_LangText t ON t.Id=p.NameLtId
        OUTER APPLY (SELECT MAX(CASE WHEN l.LangCode='en' THEN i.LangTextVal END) En,
          MAX(CASE WHEN l.LangCode='ar' THEN i.LangTextVal END) Ar
          FROM LinkWinBase.dbo.tb_Basc_LangTextItem i JOIN LinkWinBase.dbo.tb_Basc_Language l ON i.LanguageId=l.Id
          WHERE i.LangTextId=t.Id AND i.IsDeleted=0 AND l.IsDeleted=0) n

        """;
    private const string Select = "SELECT p.*,t.DefaultVal Zh,n.En,n.Ar,CAST(IIF(p.CreatorId=0 AND p.CreatorNic='CarrierDiscovery' AND p.UpdaterId IS NULL AND p.IsActive=0,1,0) AS bit) PendingReview " + Source;

    public async Task<AdminPage<ProfileDto>> List(AdminQuery query, CancellationToken ct)
    {
        var args = new { key = query.Keyword?.Trim() ?? "", skip = (long)(query.Page-1)*query.Size, take = query.Size };
        const string filter = " WHERE @key='' OR CHARINDEX(@key,CONCAT(p.ProfileCode,' ',p.OcrAction,' ',t.DefaultVal,' ',n.En,' ',n.Ar))>0";
        var total = (await db.Ado.QueryAsync<int>("SELECT COUNT(*) " + Source + filter,args,ct)).Single();
        var rows = await db.Ado.QueryAsync<ProfileDto>(Select + filter +
            " ORDER BY p.IsActive DESC,p.ProfileCode,p.Version DESC OFFSET @skip ROWS FETCH NEXT @take ROWS ONLY",args,ct);
        return new(rows,total);
    }

    public Task<List<ProfileDto>> Available(string action, CancellationToken ct) =>
        db.Ado.QueryAsync<ProfileDto>(Select + " WHERE p.IsActive=1 AND p.OcrAction=@action ORDER BY p.IsDefault DESC,p.Priority DESC,p.Id",
            new { action },ct);

    public async Task<ProfileDto?> Get(int id, CancellationToken ct) =>
        (await db.Ado.QueryAsync<ProfileDto>("SELECT * FROM dbo.tb_OcrAi_Profile WHERE Id=@id",new { id },ct)).SingleOrDefault();

    public async Task<int> Publish(int? id, ProfileDto p, int userId, string? nick, CancellationToken ct)
    {
        const string sql = """
            SET XACT_ABORT ON;
            BEGIN TRY
            BEGIN TRAN;
            DECLARE @lock int,@nameId int,@next int,@now datetime2=SYSUTCDATETIME();
            EXEC @lock=sys.sp_getapplock @Resource='LinkWin.ProfilePublish',@LockMode='Exclusive',@LockOwner='Transaction',@LockTimeout=5000;
            IF @lock<0 THROW 51520,'Profile busy',1;
            SELECT @next=ISNULL(MAX(Version),0)+1 FROM dbo.tb_OcrAi_Profile WHERE ProfileCode=@ProfileCode;
            IF (@old=0 AND @next<>1) OR (@old<>0 AND NOT EXISTS(SELECT 1 FROM dbo.tb_OcrAi_Profile
                WHERE Id=@old AND RowVer=@RowVer AND ProfileCode=@ProfileCode AND OcrAction=@OcrAction AND Version=@next-1))
                OR NOT EXISTS(SELECT 1 FROM dbo.vw_OcrAi_AiModel WHERE Code=@ModelCode AND IsEnabled=1 AND ProviderEnabled=1)
                OR EXISTS(SELECT 1 FROM dbo.tb_OcrAi_Profile WHERE ProfileCode=@ProfileCode AND IsDefault<>@IsDefault)
                OR (@IsDefault=1 AND (@IsActive=0 OR EXISTS(SELECT 1 FROM dbo.tb_OcrAi_Profile WHERE OcrAction=@OcrAction
                    AND ProfileCode<>@ProfileCode AND IsDefault=1 AND IsActive=1)))
            BEGIN ROLLBACK; SELECT 0; RETURN; END;
            DECLARE @area int=(SELECT Id FROM LinkWinBase.dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaType=3 AND AreaCode='OcrAi.Profile' AND IsDeleted=0);
            INSERT LinkWinBase.dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
            VALUES(@area,CONCAT('Profile.',NEWID()),@ProfileCode,@Zh,0,0,@userId,@nick,@now);
            SET @nameId=SCOPE_IDENTITY();
            INSERT LinkWinBase.dbo.tb_Basc_LangTextItem(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
            SELECT @nameId,Id,IIF(LangCode='en',@En,@Ar),0,@userId,@nick,@now FROM LinkWinBase.dbo.tb_Basc_Language
            WHERE IsDeleted=0 AND LangCode IN ('en','ar') AND NULLIF(IIF(LangCode='en',@En,@Ar),'') IS NOT NULL;
            UPDATE dbo.tb_OcrAi_Profile SET IsActive=0,UpdaterId=@userId,UpdateTime=@now WHERE Id=@old;
            INSERT dbo.tb_OcrAi_Profile(OcrAction,ProfileCode,NameLtId,NameLtCn,ActionCode,ModelCode,OcrPrompt,OcrCheckRule,
              MatchRule,Priority,IsDefault,Version,IsActive,Remark,CreatorId,CreatorNic)
            VALUES(@OcrAction,@ProfileCode,@nameId,@Zh,@ActionCode,@ModelCode,@OcrPrompt,@OcrCheckRule,
              @MatchRule,@Priority,@IsDefault,@next,@IsActive,@Remark,@userId,@nick);
            DECLARE @result int=SCOPE_IDENTITY();
            COMMIT;
            SELECT @result;
            END TRY BEGIN CATCH
            IF @@TRANCOUNT>0 ROLLBACK;
            THROW;
            END CATCH;
            """;
        return (await db.Ado.QueryAsync<int>(sql,new { old=id??0,p.ProfileCode,p.OcrAction,p.ActionCode,p.ModelCode,
            p.OcrPrompt,p.OcrCheckRule,p.MatchRule,p.Priority,p.IsDefault,p.IsActive,p.Remark,p.Zh,p.En,p.Ar,
            RowVer=p.RowVer??Array.Empty<byte>(),userId,nick },ct)).Single();
    }
}
