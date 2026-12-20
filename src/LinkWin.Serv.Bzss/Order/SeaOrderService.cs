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

    public async Task<object> Options(CancellationToken ct = default)
    {
        var rows = await db.OptionsAsync(ConfiguredApprover, ct);
        await ResolveCatalogAsync(rows["types"].Concat(rows["products"]).Concat(rows["statuses"]).ToList(), ct, ("NameLtId", "DisplayName"));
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
            requiredDocuments = config.GetSection("SeaOrders:RequiredDocuments").Get<string[]>() ?? [],
            customers = rows["customers"], suppliers = rows["suppliers"], custAgents = rows["custAgents"],
            carriers = rows["carriers"], ports = rows["ports"],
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

    public async Task<object> Search(SeaSearch q, CancellationToken ct = default)
    {
        var tokens = (q.Numbers ?? "").Split([',', '，', '\r', '\n'], StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries).Distinct().ToArray();
        if (tokens.Length > 500) throw new BusinessException("每次最多查询 500 个编号");
        var rows = await db.SearchAsync(q, tokens, ct);
        var byBox = q.Scope == "container";
        if (!byBox) await ResolveCatalogAsync(rows["items"], ct, ("ServTypeNameLtId", "ServTypeName"), ("ServNameLtId", "ServName"));
        return new
        {
            primary = rows["primary"], stages = rows["stages"], counts = rows["counts"],
            total = rows["total"].Single().Number("Qty"), items = rows["items"]
        };
    }

    public Task<object> Detail(long id, CancellationToken ct = default) => db.RunTransactionAsync<object>(async () =>
    {
        var rows = await db.DetailAsync(id, ct);
        await ResolveCatalogAsync(rows["header"], ct, ("ServTypeNameLtId", "ServTypeName"), ("ServNameLtId", "ServName"));
        return new
        {
            header = rows["header"].SingleOrDefault() ?? throw new BusinessException("记录不存在或不属于本单"),
            parts = rows["parts"], bill = rows["bill"].SingleOrDefault(), invoice = rows["invoice"].SingleOrDefault(),
            boxes = rows["boxes"], goods = rows["goods"], files = rows["files"], costs = rows["costs"],
            events = rows["events"], documents = rows["files"].DistinctBy(x => x.Number("ServItemAttnId"))
                .Select(x => new { Id = x["Id"], ServItemAttnId = x["ServItemAttnId"], AttnName = x["AttnName"],
                    FileName = x["AttnName"], NeAudit = x["NeAudit"], NeExtract = x["NeExtract"] }), fees = rows["fees"]
        };
    }, ct);
}
