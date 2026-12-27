using LinkWin.Core.Localization;
using LinkWin.Dtos.Docs.OcrAi;
using LinkWin.Ent.Docs.OcrAi;
using System.Globalization;
using LinkWin.Core.Dtos;
using LinkWin.Repo.Docs.OcrAi;
using Microsoft.Data.SqlClient;
using LinkWin.Serv.Docs.Ai;

namespace LinkWin.Serv.Docs.OcrAi;

public sealed class OcrAiAdminService(IOcrAiAdminRepository repo, IProviderAccess access) : IOcrAiAdminService
{
    public Task<AdminPage<ProviderDto>> Providers(AdminQuery query, CancellationToken ct) => repo.Providers(query,ct);
    public Task<List<ProviderDto>> ProviderOptions(CancellationToken ct) => repo.ProviderOptions(ct);

    public async Task<int> TestProvider(int id, CancellationToken ct) =>
        await access.TestAsync(await repo.Provider(id,ct) ?? throw new BusinessException("服务商不存在"),ct);

    public async Task<int> SaveProvider(int? id, ProviderInput input, CancellationToken ct)
    {
        if (input.Protocol != "OpenAICompatible" || !Uri.TryCreate(input.BaseUrl.Trim(),UriKind.Absolute,out var uri)
            || uri.Scheme!="https" || uri.HostNameType!=UriHostNameType.Dns || uri.IsLoopback ||
            uri.UserInfo!="" || uri.Query!="" || uri.Fragment!="")
            throw new BusinessException("请填写有效的 HTTPS 服务地址，不含账号、查询参数或片段");
        if (ProviderEndpoint.InteractiveOnly(uri))
            throw new BusinessException("Token Plan 和 Coding Plan 仅支持交互式工具，请使用百炼业务 API 地址和配套密钥");
        input.BaseUrl = uri.AbsoluteUri.TrimEnd('/') + "/";
        if (input.BaseUrl.Length>500) throw new BusinessException("服务地址过长");
        var key = input.ApiKey?.Trim();
        if (string.IsNullOrEmpty(key))
        {
            if (id == null || (await repo.Provider(id.Value,ct))?.BaseUrl != input.BaseUrl)
                throw new BusinessException("新增服务商或更改地址时须填写密钥");
        }
        else if (key.Any(c => c < 33 || c > 126)) throw new BusinessException("密钥格式无效");
        var cipher = string.IsNullOrEmpty(key) ? null : access.Protect(input.Code,input.BaseUrl,key);
        return await Write(() => repo.SaveProvider(id,input,cipher,ct));
    }

    public Task<AdminPage<AiModel>> Models(AdminQuery q, CancellationToken ct) => repo.Models(q, ct);
    public Task<List<AiModel>> Options(CancellationToken ct) => repo.Options(ct);
    public Task<AdminPage<PriceDto>> Prices(AdminQuery q, CancellationToken ct) => repo.Prices(q, ct);
    public Task<AdminPage<RecognitionAdminDto>> Records(AdminQuery q, CancellationToken ct) => repo.Records(q, ct);
    public async Task<RecognitionAdminDto?> Detail(int id, CancellationToken ct) =>
        await repo.Detail(id, ct) ?? throw new BusinessException("识别记录不存在", ApiCodes.NotFound);
    public Task<AdminPage<AiUsage>> Calls(AdminQuery q, CancellationToken ct) => repo.Calls(q, Period(q), ct);
    public Task<List<UsageSummary>> Summary(AdminQuery q, CancellationToken ct) => repo.Summary(q, Period(q), ct);

    private static (DateTime Start, DateTime End) Period(AdminQuery q)
    {
        if (!DateTime.TryParseExact(q.Month, "yyyy-MM", CultureInfo.InvariantCulture, DateTimeStyles.None, out var month)
            || month.Year is < 2000 or >= 9999) throw new BusinessException("请提供有效月份");
        var zone = DisplayTimeZone.Resolve(q.TimeZone);
        return (DisplayTimeZone.StartUtc(month, zone), DisplayTimeZone.StartUtc(month.AddMonths(1), zone));
    }

    public Task<int> SaveModel(int? id, ModelInput input, CancellationToken ct)
    {
        if (decimal.Round(input.Temperature,2)!=input.Temperature) throw new BusinessException("温度最多两位小数");
        if (string.IsNullOrWhiteSpace(input.ExtraParams)) input.ExtraParams=null;
        ModelParameters.Parse(input.ExtraParams);
        return Write(() => repo.SaveModel(id, input, ct));
    }

    public Task<int> SavePrice(int? id, PriceInput input, CancellationToken ct)
    {
        foreach (var price in new[] { input.InputPrice, input.OutputPrice })
            if (price is null or < 0 or >= 10000000000m || decimal.Round(price.Value,8) != price)
                throw new BusinessException("单价须为非负数，最多保留 8 位小数");
        return Write(() => repo.SavePrice(id, input, ct));
    }

    public Task<int> DeletePrice(int id, byte[] version, CancellationToken ct) =>
        Write(() => repo.DeletePrice(id, version, ct));

    private static async Task<int> Write(Func<Task<int>> operation)
    {
        try
        {
            if (await operation() != 1) throw new BusinessException("记录已变化或存在在途任务，请刷新后重试", ApiCodes.Conflict);
            return 1;
        }
        catch (Exception ex) when (ex is SqlException { Number: 2601 or 2627 or 547 } ||
                                   ex.InnerException is SqlException { Number: 2601 or 2627 or 547 })
        {
            throw new BusinessException("编码、模型名称或价格上限重复，或关联记录不存在", ApiCodes.Conflict);
        }
    }
}
