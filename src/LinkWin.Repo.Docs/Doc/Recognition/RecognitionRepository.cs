using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Docs.Doc;
using LinkWin.Repository;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.DependencyInjection;

namespace LinkWin.Repo.Docs.Doc;

public sealed class RecognitionRepository([FromKeyedServices(DbKeys.Docs)] IFreeSql db) : IRecognitionRepository
{
    // 轮询、重复提交和附件替换检查均不需要加载加密文件。
    private static async Task<Recognition?> FirstAsync(ISelect<Recognition> query, CancellationToken ct) =>
        (await query.Limit(1).ToListAsync(x => new Recognition
        {
            Id = x.Id, AppId = x.AppId, CreatorId = x.CreatorId, RequestId = x.RequestId, SourceType = x.SourceType,
            BusinessId = x.BusinessId, AttachmentId = x.AttachmentId, FormFileId = x.FormFileId, AttnType = x.AttnType,
            RowVer = x.RowVer, Statusi = x.Statusi, AttemptCount = x.AttemptCount, CreateTime = x.CreateTime,
            FinishedAt = x.FinishedAt, ErrorCode = x.ErrorCode, ResultJson = x.ResultJson, ValidationJson = x.ValidationJson
        }, ct)).SingleOrDefault();

    private ISelect<Recognition> Mine(int appId, int userId) =>
        db.Select<Recognition>().Where(x => x.AppId == appId && x.CreatorId == userId && x.InvalidatedAt == null);

    public async Task<Recognition?> GetAsync(int appId, int userId, int id, CancellationToken ct) =>
        await FirstAsync(Mine(appId, userId).Where(x => x.Id == id), ct);

    public async Task<Recognition?> LatestAsync(int appId, int userId, string source, int businessId,
        int attachmentId, CancellationToken ct, int? successFileId = null)
    {
        var query = Mine(appId, userId).Where(x => x.SourceType == source && x.BusinessId == businessId &&
            x.AttachmentId == attachmentId);
        if (successFileId is int fileId)
            query = query.Where(x => x.FormFileId == fileId && (x.Statusi == 2 || x.Statusi == 4) && x.ResultJson != null);
        return await FirstAsync(query.OrderByDescending(x => x.Id), ct);
    }

    public async Task<Recognition?> FindActiveAsync(int appId, string source, int businessId, int attachmentId, CancellationToken ct) =>
        await FirstAsync(db.Select<Recognition>().Where(x => x.AppId == appId && x.SourceType == source &&
            x.BusinessId == businessId && x.AttachmentId == attachmentId && x.Statusi < 2 && x.InvalidatedAt == null), ct);

    public async Task InvalidateAsync(Recognition previous, CancellationToken ct)
    {
        await db.Update<Recognition>().Set(x => x.InvalidatedAt, DateTime.UtcNow)
            .Set(x => x.InputPayload, (byte[]?)null)
            .Where(x => x.Id == previous.Id && x.AppId == previous.AppId && x.RowVer == previous.RowVer &&
                x.InvalidatedAt == null).ExecuteAffrowsAsync(ct);
    }

    public Task<int> ApplyAsync(Recognition row, string json, CancellationToken ct) =>
        db.Ado.ExecuteNonQueryAsync("""
            UPDATE dbo.tb_OcrAi_Recognition SET Statusi=4, AppliedBy=@CreatorId, AppliedAt=SYSUTCDATETIME(),
                AppliedJson=@json, UpdaterId=@CreatorId, UpdateTime=SYSUTCDATETIME()
            WHERE Id=@Id AND AppId=@AppId AND CreatorId=@CreatorId AND RowVer=@RowVer
              AND Statusi=2 AND InvalidatedAt IS NULL
            """, new { row.Id, row.AppId, row.CreatorId, row.RowVer, json }, ct);

    public async Task<int> EnqueueAsync(Recognition row, CancellationToken ct)
    {
        try
        {
            return checked((int)await db.Insert(row).InsertColumns(x => new { x.AppId, x.RequestId, x.SourceType,
                x.BusinessId, x.AttachmentId, x.FormFileId, x.AttnType, x.SchemaVersion, x.CreatorId, x.CreatorNic,
                x.OcrAction, x.ProfileId, x.ProfileCode, x.ProfileVersion, x.MatchType, x.MatchResult,
                x.Provider, x.ModelName, x.PromptVersion, x.FileHash, x.InputPayload })
                .ExecuteIdentityAsync(ct));
        }
        catch (Exception ex) when (ex is SqlException { Number: 2601 or 2627 } ||
                                   ex.InnerException is SqlException { Number: 2601 or 2627 })
        {
            var existing = await FirstAsync(Mine(row.AppId, row.CreatorId).Where(x => x.RequestId == row.RequestId), ct);
            if (existing != null && existing.SourceType == row.SourceType && existing.BusinessId == row.BusinessId &&
                existing.AttachmentId == row.AttachmentId && existing.FormFileId == row.FormFileId)
                return existing.Id;
            throw new BusinessException("请求编号已使用或该附件已有进行中的任务", ApiCodes.Conflict);
        }
    }
}
