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
    ICodexRepository codex, ILangTextService? texts = null) : ISeaOrderService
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
        await ResolveCatalogAsync(rows["suppliers"].Concat(rows["custAgents"]).Concat(rows["carriers"])
            .Concat(rows["customs"]).Concat(rows["ports"]).Concat(rows["types"]).Concat(rows["products"]).Concat(rows["statuses"]).ToList(), ct, ("NameLtId", "DisplayName"));
        var fees = rows["fees"];
        if (texts != null)
        {
            var names = await texts.GetDisplayTextsAsync(fees.SelectMany(f => new[] { (int)f.Number("NameLtId"), (int)f.Number("ItemLtId") }), ct);
            foreach (var fee in fees)
            {
                if (names.TryGetValue((int)fee.Number("ItemLtId"), out var item)) fee["DisplayName"] = item;
                if (names.TryGetValue((int)fee.Number("NameLtId"), out var name)) fee["FeeUnitName"] = name;
            }
        }
        foreach (var fee in fees)
        {
            fee.Remove("ItemLtId");
            fee.Remove("NameLtId");
        }
        return new
        {
            canApprove = rows["approval"].Count == 1,
            statuses = rows["statuses"],
            customers = rows["customers"], suppliers = rows["suppliers"], custAgents = rows["custAgents"],
            carriers = rows["carriers"], customs = rows["customs"], ports = rows["ports"],
            consignees = rows["consignees"], types = rows["types"], products = rows["products"], fees = rows["fees"]
        };
    }

    private async Task ResolveCatalogAsync(List<Row> rows, CancellationToken ct, params (string Id, string Label)[] fields)
    {
        if (rows.Count == 0 || texts == null) return;
        var names = await texts.GetDisplayTextsAsync(rows.SelectMany(row => fields.Select(f => (int)row.Number(f.Id))), ct);
        foreach (var row in rows)
        foreach (var field in fields)
        {
            row[field.Label] = names.GetValueOrDefault((int)row.Number(field.Id)) ?? row.Text("Code");
            row.Remove(field.Id);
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
            total = rows["total"].Single().Number("Qty"), items = rows["items"]
        };
    }

    private async Task ResolveAttachmentNamesAsync(IReadOnlyList<Row> files, CancellationToken ct = default)
    {
        if (files.Count == 0) return;
        var names = texts == null ? null : await texts.GetDisplayTextsAsync(files.Select(f => (int)f.Number("NameLtId")), ct);
        foreach (var file in files)
        {
            var name = names?.GetValueOrDefault((int)file.Number("NameLtId"));
            file["AttnName"] = string.IsNullOrWhiteSpace(name) ? file.Text("AttnType") : name;
            file.Remove("NameLtId");
        }
    }

    private async Task<string[]> MissingRequiredNamesAsync(long id)
    {
        var files = await db.MissingRequiredDocumentsAsync(id);
        await ResolveAttachmentNamesAsync(files);
        return files.Select(file => file.Text("AttnName")).ToArray();
    }

    public Task<object> Detail(long id, CancellationToken ct = default) => db.RunTransactionAsync<object>(async () =>
    {
        var rows = await db.DetailAsync(id, ct);
        await ResolveAttachmentNamesAsync(rows["files"], ct);
        await ResolveCatalogAsync(rows["header"], ct, ("ServTypeNameLtId", "ServTypeName"), ("ServNameLtId", "ServName"));
        return new
        {
            header = rows["header"].SingleOrDefault() ?? throw new BusinessException("记录不存在或不属于本单"),
            parts = rows["parts"], bill = rows["bill"].SingleOrDefault(), invoice = rows["invoice"].SingleOrDefault(),
            boxes = rows["boxes"], goods = rows["goods"], files = rows["files"], costs = rows["costs"],
            events = rows["events"], documents = rows["files"].DistinctBy(x => x.Number("ServItemAttnId"))
                .Select(x => new { Id = x["Id"], ServItemAttnId = x["ServItemAttnId"], AttnType = x["AttnType"],
                    AttnName = x["AttnName"], FileName = x["AttnType"], IsNeedful = x["IsNeedful"], NeAudit = x["NeAudit"], NeExtract = x["NeExtract"] }), fees = rows["fees"]
        };
    }, ct);
}
