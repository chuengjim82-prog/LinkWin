using LinkWin.Dtos.Docs.OcrAi;
using LinkWin.Ent.Docs.OcrAi;
using LinkWin.Repository;
using Microsoft.Extensions.DependencyInjection;

namespace LinkWin.Repo.Docs.OcrAi;

public sealed class OcrAiAdminRepository([FromKeyedServices(DbKeys.Docs)] IFreeSql db, ICurrentUser user) : IOcrAiAdminRepository
{
    private static object Args(AdminQuery q, (DateTime Start, DateTime End)? period = null) => new
    {
        key = q.Keyword?.Trim() ?? "", skip = (long)(q.Page - 1) * q.Size, take = q.Size,
        app = q.AppId ?? 0, status = q.Status ?? -1, start = period?.Start ?? DateTime.UnixEpoch,
        until = period?.End ?? DateTime.UnixEpoch
    };

    // SQL 片段均为本仓储内的固定值。所有搜索条件使用参数。
    private async Task<AdminPage<T>> Page<T>(string fields, string source, string order, object args, CancellationToken ct)
    {
        var count = (await db.Ado.QueryAsync<int>("SELECT COUNT(*) " + source, args, ct)).Single();
        var rows = await db.Ado.QueryAsync<T>($"SELECT {fields} {source} ORDER BY {order} OFFSET @skip ROWS FETCH NEXT @take ROWS ONLY", args, ct);
        return new(rows, count);
    }

    public Task<AdminPage<AiModel>> Models(AdminQuery query, CancellationToken ct) =>
        Page<AiModel>("*", "FROM dbo.vw_OcrAi_AiModel WHERE (@key='' OR CHARINDEX(@key,CONCAT(Code,' ',Zh,' ',En,' ',Ar,' ',Provider,' ',ModelName,' ',Currency))>0)",
            "Id DESC", Args(query), ct);

    public Task<List<AiModel>> Options(CancellationToken ct) =>
        db.Select<AiModel>().OrderBy(x => x.Code).ToListAsync(ct);

    public Task<AdminPage<PriceDto>> Prices(AdminQuery query, CancellationToken ct) =>
        Page<PriceDto>("p.*,m.ModelName,m.Provider,m.Currency",
            "FROM dbo.tb_OcrAi_AiModelPrice p JOIN dbo.vw_OcrAi_AiModel m ON m.Id=p.ModelId WHERE (@key='' OR CHARINDEX(@key,CONCAT(m.Code,' ',m.Provider,' ',m.ModelName,' ',m.Currency))>0)",
            "p.ModelId,p.MaxInputTokens", Args(query), ct);

    private const string RecordFields = "Id,AppId,SourceType,BusinessId,AttnType,OcrAction,ProfileId,ProfileCode,ProfileVersion,MatchType,MatchResult,ModelName,Provider,CreatorNic,Statusi,AttemptCount,ErrorCode,CreateTime,InvalidatedAt";

    public Task<AdminPage<RecognitionAdminDto>> Records(AdminQuery query, CancellationToken ct) =>
        Page<RecognitionAdminDto>(RecordFields, """
            FROM dbo.tb_OcrAi_Recognition WHERE (@app=0 OR AppId=@app) AND (@status=-1 OR Statusi=@status)
              AND (@key='' OR CHARINDEX(@key,CONCAT(Id,' ',BusinessId,' ',SourceType,' ',AttnType,' ',ProfileCode,' ',ModelName,' ',CreatorNic,' ',ErrorCode))>0)
            """, "Id DESC", Args(query), ct);

    public async Task<RecognitionAdminDto?> Detail(int id, CancellationToken ct) =>
        (await db.Ado.QueryAsync<RecognitionAdminDto>($"SELECT {RecordFields},ResultJson,ValidationJson FROM dbo.tb_OcrAi_Recognition WHERE Id=@id", new { id },ct)).SingleOrDefault();

    private const string UsageSource = """
        FROM dbo.tb_OcrAi_AiUsage WHERE CreateTime>=@start AND CreateTime<@until
          AND (@app=0 OR AppId=@app) AND (@key='' OR CHARINDEX(@key,CONCAT(RecognitionId,' ',Provider,' ',ModelName,' ',AttnType,' ',Currency,' ',ErrorCode))>0)
        """;

    public Task<AdminPage<AiUsage>> Calls(AdminQuery query, (DateTime Start, DateTime End) period, CancellationToken ct) =>
        Page<AiUsage>("*", UsageSource, "Id DESC", Args(query,period), ct);

    public Task<List<UsageSummary>> Summary(AdminQuery query, (DateTime Start, DateTime End) period, CancellationToken ct) =>
        db.Ado.QueryAsync<UsageSummary>("""
            SELECT Currency,COUNT(*) AS Calls,COUNT(CASE WHEN IsSuccess=1 THEN 1 END) AS Successes,
               COUNT(*)-COUNT(TotalAmount) AS Unpriced,SUM(CONVERT(bigint,TotalTokens)) AS Tokens,SUM(TotalAmount) AS Amount
            """ + " " + UsageSource + " GROUP BY Currency ORDER BY Currency", Args(query,period), ct);

    private const string PublicProviders = """
        SELECT p.Id,p.Code,p.NameLtId,p.Protocol,p.BaseUrl,p.TimeoutSeconds,p.IsEnabled,p.Remark,p.CreateTime,p.RowVer,
            CAST(IIF(DATALENGTH(p.ApiKeyEncrypted)>0,1,0) AS bit) HasKey,t.DefaultVal Zh,n.En,n.Ar
        FROM dbo.tb_OcrAi_AiProvider p JOIN LinkWinBase.dbo.tb_Basc_LangText t ON t.Id=p.NameLtId
        OUTER APPLY (SELECT MAX(IIF(l.LangCode='en',i.LangTextVal,NULL)) En,MAX(IIF(l.LangCode='ar',i.LangTextVal,NULL)) Ar
            FROM LinkWinBase.dbo.tb_Basc_LangTextItem i JOIN LinkWinBase.dbo.tb_Basc_Language l ON l.Id=i.LanguageId
            WHERE i.LangTextId=t.Id AND i.IsDeleted=0 AND l.IsDeleted=0)n
        """;

    public Task<AdminPage<ProviderDto>> Providers(AdminQuery q, CancellationToken ct) =>
        Page<ProviderDto>("*", "FROM (" + PublicProviders + ") a WHERE @key='' OR CHARINDEX(@key,CONCAT(Code,' ',Zh,' ',En,' ',Ar,' ',BaseUrl))>0",
            "Id DESC", Args(q), ct);

    public Task<List<ProviderDto>> ProviderOptions(CancellationToken ct) =>
        db.Ado.QueryAsync<ProviderDto>("SELECT Id,Code,Zh,En,Ar,IsEnabled FROM (" + PublicProviders + ") a ORDER BY Code", new { }, ct);

    public async Task<AiProvider?> Provider(int id, CancellationToken ct) =>
        await db.Select<AiProvider>().Where(p => p.Id == id).FirstAsync(ct);

    // 名称和配置在同一事务内写入，旧版本保存失败时一起回滚。
    private async Task<int> SaveNamed(string table, string statement, object args, CancellationToken ct)
    {
        var sql = $"""
            SET XACT_ABORT ON;
            BEGIN TRY
            BEGIN TRAN;
            DECLARE @now datetime2=SYSUTCDATETIME(),@nameId int,@area int=(
                SELECT Id FROM LinkWinBase.dbo.tb_Basc_LangArea WHERE AppsId=0 AND AreaCode='OcrAi.{table}' AND AreaType=3 AND IsDeleted=0);
            IF @id=0
            BEGIN
                INSERT LinkWinBase.dbo.tb_Basc_LangText(AreaId,TextCode,TextName,DefaultVal,SortIndex,IsDeleted,CreatorId,CreatorNic,CreateTime)
                VALUES(@area,CONCAT('Name.',NEWID()),@Code,@Zh,0,0,@uid,@nic,@now);
                SET @nameId=SCOPE_IDENTITY();
            END
            ELSE
            BEGIN
                SELECT @nameId=NameLtId FROM dbo.tb_OcrAi_{table} WITH(UPDLOCK,HOLDLOCK)
                    WHERE Id=@id AND Code COLLATE Latin1_General_100_BIN2=@Code AND RowVer=@RowVer;
                UPDATE LinkWinBase.dbo.tb_Basc_LangText SET DefaultVal=@Zh,UpdaterId=@uid,UpdaterNic=@nic,UpdateTime=@now
                    WHERE Id=@nameId AND AreaId=@area AND IsDeleted=0;
                IF @@ROWCOUNT<>1 BEGIN ROLLBACK; SELECT 0; RETURN; END;
            END;
            MERGE LinkWinBase.dbo.tb_Basc_LangTextItem WITH(HOLDLOCK) AS t
            USING (SELECT Id,IIF(LangCode='en',@En,@Ar) Val FROM LinkWinBase.dbo.tb_Basc_Language
                WHERE LangCode IN ('en','ar') AND IsDeleted=0) AS n
            ON t.LangTextId=@nameId AND t.LanguageId=n.Id AND t.IsDeleted=0
            WHEN MATCHED THEN UPDATE SET LangTextVal=n.Val,IsDeleted=IIF(n.Val='',1,0),UpdaterId=@uid,UpdaterNic=@nic,UpdateTime=@now
            WHEN NOT MATCHED AND n.Val<>'' THEN INSERT(LangTextId,LanguageId,LangTextVal,IsDeleted,CreatorId,CreatorNic,CreateTime)
                VALUES(@nameId,n.Id,n.Val,0,@uid,@nic,@now);
            {statement}
            IF @@ROWCOUNT<>1 BEGIN ROLLBACK; SELECT 0; RETURN; END;
            COMMIT;
            SELECT 1;
            END TRY BEGIN CATCH
            IF @@TRANCOUNT>0 ROLLBACK;
            THROW;
            END CATCH;
            """;
        return (await db.Ado.QueryAsync<int>(sql, args, ct)).Single();
    }

    public Task<int> SaveProvider(int? id, ProviderInput p, byte[]? cipher, CancellationToken ct) =>
        SaveNamed("AiProvider", id == null ? """
            INSERT dbo.tb_OcrAi_AiProvider(Code,NameLtId,NameLtCn,Protocol,BaseUrl,ApiKeyEncrypted,TimeoutSeconds,IsEnabled,Remark,CreatorId,CreatorNic)
            VALUES(@Code,@nameId,@Zh,@Protocol,@BaseUrl,@cipher,@TimeoutSeconds,@IsEnabled,@Remark,@uid,@nic);
            """ : """
            UPDATE dbo.tb_OcrAi_AiProvider SET NameLtCn=@Zh,Protocol=@Protocol,BaseUrl=@BaseUrl,ApiKeyEncrypted=COALESCE(CONVERT(varbinary(max),@cipher),ApiKeyEncrypted),
                TimeoutSeconds=@TimeoutSeconds,IsEnabled=@IsEnabled,Remark=@Remark,UpdaterId=@uid,UpdaterNic=@nic,UpdateTime=@now
            WHERE Id=@id AND (BaseUrl COLLATE Latin1_General_100_BIN2=@BaseUrl OR @cipher IS NOT NULL)
                AND NOT EXISTS(SELECT 1 FROM dbo.tb_OcrAi_Recognition WHERE Provider=@Code AND Statusi<2 AND InvalidatedAt IS NULL);
            """, new { id=id??0,p.Code,p.Protocol,p.BaseUrl,cipher,p.TimeoutSeconds,p.IsEnabled,p.Remark,
                p.Zh,En=p.En??"",Ar=p.Ar??"",RowVer=p.RowVer??Array.Empty<byte>(),uid=user.UserId,nic=user.UserNic??"" },ct);

    public Task<int> SaveModel(int? id, ModelInput m, CancellationToken ct) =>
        SaveNamed("AiModel", id == null ? """
            INSERT dbo.tb_OcrAi_AiModel(Code,NameLtId,NameLtCn,ProviderId,ModelName,Currency,Temperature,MaxTokens,DisableThinking,ExtraParams,IsEnabled)
            VALUES(@Code,@nameId,@Zh,@ProviderId,@ModelName,@Currency,@Temperature,@MaxTokens,@DisableThinking,@ExtraParams,@IsEnabled);
            """ : """
            UPDATE m SET NameLtCn=@Zh,ProviderId=@ProviderId,ModelName=@ModelName,Temperature=@Temperature,MaxTokens=@MaxTokens,
                DisableThinking=@DisableThinking,ExtraParams=@ExtraParams,IsEnabled=@IsEnabled,UpdateTime=@now
            FROM dbo.tb_OcrAi_AiModel m JOIN dbo.tb_OcrAi_AiProvider p ON m.ProviderId=p.Id
            WHERE m.Id=@id AND m.Currency=@Currency AND NOT EXISTS(
                SELECT 1 FROM dbo.tb_OcrAi_Recognition r WHERE r.Provider=p.Code AND r.ModelName=m.ModelName AND r.Statusi<2 AND r.InvalidatedAt IS NULL);
            """, new {id=id??0,m.Code,m.ProviderId,m.ModelName,m.Currency,m.Temperature,m.MaxTokens,m.DisableThinking,m.ExtraParams,m.IsEnabled,
                m.Zh,En=m.En??"",Ar=m.Ar??"",RowVer=m.RowVer??Array.Empty<byte>(),uid=user.UserId,nic=user.UserNic??""},ct);

    public Task<int> SavePrice(int? id, PriceInput input, CancellationToken ct) =>
        db.Ado.ExecuteNonQueryAsync(id == null
            ? "INSERT dbo.tb_OcrAi_AiModelPrice(ModelId,MaxInputTokens,InputPrice,OutputPrice) VALUES(@ModelId,@MaxInputTokens,@InputPrice,@OutputPrice)"
            : "UPDATE dbo.tb_OcrAi_AiModelPrice SET MaxInputTokens=@MaxInputTokens,InputPrice=@InputPrice,OutputPrice=@OutputPrice WHERE Id=@id AND ModelId=@ModelId AND RowVer=@RowVer",
            new { id, input.ModelId, input.MaxInputTokens, input.InputPrice, input.OutputPrice, input.RowVer }, ct);

    public Task<int> DeletePrice(int id, byte[] version, CancellationToken ct) =>
        db.Ado.ExecuteNonQueryAsync("DELETE FROM dbo.tb_OcrAi_AiModelPrice WHERE Id=@id AND RowVer=@version",
            new { id, version }, ct);
}
