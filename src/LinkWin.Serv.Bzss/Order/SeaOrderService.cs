using System.Text.RegularExpressions;
using LinkWin.Core.Localization;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Order;
using LinkWin.Repo.Base.Basc;
using LinkWin.Repo.Bzss.Order;
using LinkWin.Repository;
using Microsoft.Extensions.Configuration;

namespace LinkWin.Serv.Bzss.Order;

public sealed partial class SeaOrderService(ISeaRepository db, ICurrentUser user, IConfiguration config,
    ICodexRepository codex, ILanguageResourceService? texts = null, IMasarClient? masar = null) : ISeaOrderService
{
    bool ConfiguredApprover => config.GetSection("SeaOrders:Approvers").Get<int[]>()?.Contains(user.UserId) == true;
    Task<bool> CanApprove() => ConfiguredApprover ? Task.FromResult(true) : db.IsAdminAsync();

    public async Task<object> BrokerCodes(int consigneeId, int custPortId, CancellationToken ct = default)
    {
        Require(consigneeId > 0 && custPortId > 0, "请选择收货主体和清关口岸");
        return new { brokerAuthCodes = await db.BrokerCodesAsync(consigneeId, custPortId, ct) };
    }

    public async Task<object> Options(CancellationToken ct = default)
    {
        var rows = await db.OptionsAsync(ConfiguredApprover, ct);
        await ResolveOptionsAsync(rows, ct);
        await ResolveCatalogAsync(rows["fees"], ct, ("ItemLtId", "DisplayName"), ("NameLtId", "FeeUnitName"));
        return new
        {
            canRollback = rows["rollback"].Count == 1,
            canApprove = rows["approval"].Count == 1,
            statuses = rows["statuses"],
            customers = rows["customers"], suppliers = rows["suppliers"], custAgents = rows["custAgents"],
            carriers = rows["carriers"], customs = rows["customs"], ports = rows["ports"],
            consignees = rows["consignees"], types = rows["types"], products = rows["products"], fees = rows["fees"]
        };
    }

    private async Task ResolveOptionsAsync(Dictionary<string, List<Row>> rows, CancellationToken ct)
    {
        var displayRows = new[] { "suppliers", "ports", "types", "products", "statuses" }
            .SelectMany(key => rows[key]).ToList();
        await ResolveCatalogAsync(displayRows, ct, ("NameLtId", "DisplayName"));

        string[] keys = ["custAgents", "carriers", "customs"];
        var ids = keys.SelectMany(key => rows[key]).Select(row => (int)row.Number("NameLtId"));
        var names = texts == null ? null : await texts.GetListAsync(ids, ct);
        foreach (var key in keys)
        foreach (var row in rows[key])
        {
            var name = names?.GetValueOrDefault((int)row.Number("NameLtId"));
            row["DisplayName"] = name?.DisplayName ?? row.Text("Code");
            row.Remove("NameLtId");
            // 提单识别按原文和各语种别名匹配，不能用当前语言的显示值覆盖缺失译文。
            row["NameCn"] = name?.Values.GetValueOrDefault("zh");
            row["NameEn"] = name?.Values.GetValueOrDefault("en");
            row["NameLc"] = name?.Values.GetValueOrDefault("ar");
        }
    }

    private async Task ResolveCatalogAsync(List<Row> rows, CancellationToken ct, params (string Id, string Label)[] fields)
    {
        if (rows.Count == 0) return;
        var columns = fields.Select(f => (f.Id, Chinese: f.Id[..^2] + "Cn", f.Label)).ToArray();
        var names = texts == null ? null : await texts.ResolveDisplayNamesAsync(
            rows.SelectMany(row => columns.Select(f => ((int)row.Number(f.Id), (string?)row.Text(f.Chinese)))), ct);
        foreach (var row in rows)
        foreach (var field in columns)
        {
            var name = names?.GetValueOrDefault((int)row.Number(field.Id));
            row[field.Label] = name ?? row.Text("Code");
            row.Remove(field.Id);
            row.Remove(field.Chinese);
        }
    }

    private static string[] ParseNumbers(string? input)
    {
        if (string.IsNullOrWhiteSpace(input)) return [];
        var numbers = Regex.Split(input, @"[\s,，;；、،؛]+")
            .Where(n => n.Length > 0).Distinct().Take(501).ToArray();
        if (numbers.Length > 500) throw new BusinessException("每个查询框最多输入 500 个不同编号");
        return numbers;
    }

    public async Task<object> Search(SeaSearch q, CancellationToken ct = default)
    {
        var rows = await db.SearchAsync(q, ParseNumbers(q.Numbers), ParseNumbers(q.ContainerNumbers), ct);
        var byBox = q.Scope == "container";
        if (!byBox) await ResolveCatalogAsync(rows["items"], ct, ("ServTypeNameLtId", "ServTypeName"), ("ServNameLtId", "ServName"));
        return new
        {
            primary = rows["primary"], stages = rows["stages"], counts = rows["counts"],
            total = Convert.ToInt64(rows["total"].Single()["Qty"]), items = rows["items"]
        };
    }

    private async Task ResolveAttachmentsAsync(IReadOnlyList<Row> files, CancellationToken ct = default)
    {
        if (files.Count == 0) return;
        var names = texts == null ? null : await texts.ResolveDisplayNamesAsync(
            files.Select(f => ((int)f.Number("NameLtId"), (string?)f.Text("NameLtCn"))), ct);
        foreach (var file in files)
        {
            var name = names?.GetValueOrDefault((int)file.Number("NameLtId"));
            file["AttnName"] = string.IsNullOrWhiteSpace(name) ? file.Text("AttnType") : name;
            // 旧单可能早于识别配置。接口返回当前开关，补传时仍复制原始订单快照。
            if (file.ContainsKey("OcrAction")) file["NeExtract"] = !string.IsNullOrWhiteSpace(file.Text("OcrAction"));
            file.Remove("NameLtId");
            file.Remove("NameLtCn");
        }
    }

    private async Task<string[]> MissingRequiredNamesAsync(int id, int statusId, int boxId = 0,
        bool includeReview = true, bool reviewing = false)
    {
        var files = await db.MissingRequiredDocumentsAsync(id, statusId, boxId, includeReview, reviewing);
        await ResolveAttachmentsAsync(files);
        return files.Select(file => file.Text("AttnName")).ToArray();
    }

    public Task<object> Detail(int id, CancellationToken ct = default) => db.RunTransactionAsync<object>(async () =>
    {
        var rows = await db.DetailAsync(id, ct);
        var header = rows["header"].SingleOrDefault() ?? throw new BusinessException("记录不存在或不属于本单");
        // 历史明细仍保留在库中，隐藏行不参与编辑、审核或识别回填。
        if (header.Number("DetailType") == 1) rows["goods"].Clear();
        if (header.Number("DetailType") == 2) rows["boxes"].Clear();
        await ResolveAttachmentsAsync(rows["files"], ct);
        await ResolveCatalogAsync(rows["costs"], ct, ("FeeLtId", "FeeName"), ("SupplierLtId", "SupplierName"),
            ("StageLtId", "StageName"));
        await ResolveCatalogAsync(rows["header"], ct, ("ServTypeNameLtId", "ServTypeName"), ("ServNameLtId", "ServName"));
        return new
        {
            header,
            parts = rows["parts"], bill = rows["bill"].SingleOrDefault(), invoice = rows["invoice"].SingleOrDefault(),
            boxes = rows["boxes"], goods = rows["goods"], files = rows["files"], costs = rows["costs"],
            events = rows["events"], documents = rows["files"].Where(x => x.Number("IsApplicable") == 1).DistinctBy(x => x.Number("ServItemAttnId"))
                .Select(x => new { Id = x["Id"], ServItemAttnId = x["ServItemAttnId"],
                    ServAttnId = x["ServAttnId"], ServStatusId = x["ServStatusId"], AttnType = x["AttnType"],
                    AttnName = x["AttnName"], FileName = x["AttnType"], IsNeedful = x["IsNeedful"], NeAudit = x["NeAudit"], NeExtract = x["NeExtract"] }),
            fees = rows["costs"].Where(x => x.Number("ServItemCostId") > 0).DistinctBy(x => x.Number("ServItemCostId"))
                .Select(x => new { Id = x["ServItemCostId"], FeeItemId = x["FeeItemId"], PayType = x["PayFeeType"],
                    IsRequired = x["IsRequired"], ServStatusId = x["ServStatusId"] })
        };
    }, ct);
}
