using System.Text.Json;
using LinkWin.Serv.Docs.Ai;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Docs.Doc;
using LinkWin.Ent.Docs.Doc;
using LinkWin.Repo.Docs.Doc;

namespace LinkWin.Serv.Docs.Doc;

public sealed class RecognitionService(IRecognitionRepository repo, IRecognitionSource source, IRecognitionPipeline pipeline) : IRecognitionService
{
    public async Task<int> CreateAsync(RecognitionCreateDto input, CancellationToken ct)
    {
        if (input.RequestId == Guid.Empty || input.BusinessId <= 0 || input.AttachmentId <= 0 || input.FormFileId <= 0)
            throw new BusinessException("请求编号或附件标识无效");
        // 只使核验前已存在的旧文件任务失效，避免迟到的请求覆盖更新的附件。
        var previous = await repo.FindActiveAsync(source.AppId, input.SourceType, input.BusinessId, input.AttachmentId, ct);
        var order = await source.OrderAsync(input.SourceType, input.BusinessId, input.AttachmentId, input.FormFileId, ct);
        if (string.IsNullOrWhiteSpace(order.Action)) throw new BusinessException("该附件未启用识别");
        var carrier = order.Data.TryGetProperty("bill",out var bill) && bill.ValueKind==JsonValueKind.Object &&
            bill.TryGetProperty("CarrierCode",out var code) ? code.GetString() : null;
        var row = new Recognition
        {
            AppId = source.AppId, CreatorId = source.UserId, CreatorNic = source.NickName,
            RequestId = input.RequestId, SourceType = input.SourceType, BusinessId = input.BusinessId,
            AttachmentId = input.AttachmentId, FormFileId = input.FormFileId, AttnType = order.Type, OcrAction = order.Action, SchemaVersion = "1"
        };
        if (previous?.FormFileId == input.FormFileId && previous.CreatorId == source.UserId &&
            previous.RequestId == input.RequestId) return previous.Id;
        await pipeline.PrepareAsync(row, await source.ReadAsync(input.FormFileId, ct), carrier, input.ProfileCode, ct);
        if (previous != null && previous.FormFileId != input.FormFileId)
            await repo.InvalidateAsync(previous, ct);
        return await repo.EnqueueAsync(row, ct);
    }

    public async Task<int> RetryAsync(int id, Guid requestId, CancellationToken ct)
    {
        var row = await repo.GetAsync(source.AppId, source.UserId, id, ct) ?? throw Missing();
        if (row.Statusi != 3 || requestId == row.RequestId)
            throw new BusinessException("仅失败任务可使用新请求编号重试", ApiCodes.Conflict);
        return await CreateAsync(new RecognitionCreateDto
        {
            RequestId = requestId, SourceType = row.SourceType, BusinessId = row.BusinessId,
            AttachmentId = row.AttachmentId, FormFileId = row.FormFileId
        }, ct);
    }

    public async Task<int> ApplyAsync(int id, ApplyRecognition input, CancellationToken ct)
    {
        var row = await repo.GetAsync(source.AppId, source.UserId, id, ct) ?? throw Missing();
        if (row.Statusi is not (2 or 4) || row.AttnType is not ("BL" or "Invoice")) throw Missing();
        var current = await source.OrderAsync(row.SourceType, row.BusinessId, row.AttachmentId, row.FormFileId, ct);
        if (current.Type != row.AttnType) throw Missing();
        if (row.Statusi == 4) return 1;
        var json = BillReceipt.Capture(input, current.Data, current.Type);
        if (await repo.ApplyAsync(row, json, ct) != 1) throw Missing();
        return 1;
    }

    public async Task<RecognitionDto> GetAsync(int id, CancellationToken ct) =>
        await ReadAsync(await repo.GetAsync(source.AppId, source.UserId, id, ct), ct);

    public async Task<RecognitionDto> LatestAsync(string sourceType, int businessId, int attachmentId, CancellationToken ct, int? successFileId = null) =>
        await ReadAsync(await repo.LatestAsync(source.AppId, source.UserId, sourceType, businessId, attachmentId, ct, successFileId), ct);

    private static BusinessException Missing() => new("识别任务不存在或已失效", ApiCodes.NotFound);

    private async Task<RecognitionDto> ReadAsync(Recognition? row, CancellationToken ct)
    {
        if (row == null) throw Missing();
        var type = await source.VerifyAsync(row.SourceType, row.BusinessId, row.AttachmentId, row.FormFileId, ct);
        if (type != row.AttnType) throw Missing();
        return new(row.Id, row.RequestId, row.SourceType, row.BusinessId, row.AttachmentId, row.FormFileId,
            row.AttnType, row.Statusi, row.AttemptCount, DateTime.SpecifyKind(row.CreateTime, DateTimeKind.Utc),
            row.FinishedAt is DateTime end ? DateTime.SpecifyKind(end, DateTimeKind.Utc) : null,
            row.ErrorCode, Parse(row.ResultJson), Parse(row.ValidationJson));
    }

    private static JsonElement? Parse(string? json) => json == null ? null : JsonSerializer.Deserialize<JsonElement>(json);
}
