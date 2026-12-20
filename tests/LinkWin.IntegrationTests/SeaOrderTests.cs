using System.Text.Json;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Bzss.Order;
using LinkWin.Repo.Bzss.Order;
using LinkWin.Repository;
using LinkWin.Serv.Bzss.Order;
using LinkWin.Service;
using Microsoft.Extensions.DependencyInjection;

namespace LinkWin.IntegrationTests;

[Collection(nameof(TestDatabase))]
public class SeaOrderTests(TestDatabase db)
{
    private static Dictionary<string, JsonElement> Values(object input) =>
        JsonSerializer.SerializeToElement(input).Deserialize<Dictionary<string, JsonElement>>()!;

    private static SeaEditor Draft(string bill) => new(Guid.NewGuid(), 0, null,
        Values(new { CustomerId = 1, ServTypeId = 1, ServNameId = 1, OrderDate = "2026-01-02" }),
        Values(new { WaybillNo = bill }), Values(new { InvoiceNo = "INV", Currency = "SAR", TtlAmount = 120 }),
        [new(-1, null, null, Values(new { ContainerNo = " c1 " })),
         new(-2, null, null, Values(new { ContainerNo = "C2" }))],
        [new(-3, -1, null, Values(new { GoodsName = "A", Currency = "SAR", Amount = 120 }))],
        [], []);

    [SqlFact]
    public async Task WaybillAcceptsIntReferencesAndFiltersByCustomsPort()
    {
        var services = new ServiceCollection();
        services.AddSingleton(db.Config);
        services.AddSingleton<ICurrentUser>(db.User);
        services.AddLinkWinRepositories(typeof(SeaRepository).Assembly);
        services.AddLinkWinServices(typeof(SeaOrderService).Assembly);
        await using var provider = services.BuildServiceProvider(validateScopes: true);
        await using var scope = provider.CreateAsyncScope();
        var service = scope.ServiceProvider.GetRequiredService<ISeaOrderService>();
        var input = Draft("BL-REF") with
        {
            Bill = Values(new { WaybillNo = "BL-REF", CustomsPortId = 1, OriginPortId = int.MaxValue })
        };
        var id = await service.SaveEditor(input);
        var detail = JsonSerializer.SerializeToElement(await service.Detail(id));
        Assert.Equal(int.MaxValue, detail.GetProperty("bill").GetProperty("OriginPortId").GetInt32());
        var query = new SeaSearch(null, "all", null, "BL-REF", null, 1, null, null, null, null);
        async Task<long> Count(SeaSearch q) =>
            JsonSerializer.SerializeToElement(await service.Search(q)).GetProperty("total").GetInt64();
        Assert.Equal(1, await Count(query));
        Assert.Equal(0, await Count(query with { CustomsPortId = 2 }));

        var invalid = Draft("BL-OVERFLOW") with
        {
            Bill = Values(new { WaybillNo = "BL-OVERFLOW", DestPortId = (long)int.MaxValue + 1 })
        };
        var error = await Assert.ThrowsAsync<BusinessException>(() => service.SaveEditor(invalid));
        Assert.Contains("DestPortId", error.Message);
    }

    [SqlFact]
    public async Task EditorIsIdempotentAndRollsBackInvalidContainerRemoval()
    {
        await using var repo = new SeaRepository(db.Config, db.User);
        var service = new SeaOrderService(repo, db.User, db.Config);
        var input = Draft("BL-EDIT");
        var id = await service.SaveEditor(input);
        Assert.Equal(id, await service.SaveEditor(input));
        var detail = JsonSerializer.SerializeToElement(await service.Detail(id));
        var box = detail.GetProperty("boxes")[0];
        var version = detail.GetProperty("header").GetProperty("RowVer").GetString();
        Assert.Equal("C1", box.GetProperty("ContainerNo").GetString());
        Assert.Equal(box.GetProperty("Id").GetInt64(), detail.GetProperty("goods")[0].GetProperty("ContainerId").GetInt64());
        var invalid = input with
        {
            RequestId = Guid.NewGuid(), OrderId = id, RowVer = version,
            Bill = Values(new { WaybillNo = "must-rollback" }), Invoice = null, Boxes = [], Goods = [],
            RemovedBoxes = [new(box.GetProperty("Id").GetInt64(), box.GetProperty("RowVer").GetString()!)]
        };
        await Assert.ThrowsAsync<BusinessException>(() => service.SaveEditor(invalid));
        var after = JsonSerializer.SerializeToElement(await service.Detail(id));
        Assert.Equal("BL-EDIT", after.GetProperty("bill").GetProperty("WaybillNo").GetString());
        Assert.Equal(version, after.GetProperty("header").GetProperty("RowVer").GetString());
        Assert.Equal(2, after.GetProperty("boxes").GetArrayLength());
    }

    [SqlFact]
    public async Task ChildFiltersFollowManagementAndKeepContainerActions()
    {
        await using var repo = new SeaRepository(db.Config, db.User);
        var service = new SeaOrderService(repo, db.User, db.Config);
        var id = await service.SaveEditor(Draft("BL-HISTORY"));
        async Task<JsonElement> Search(int status, string scope, int code) =>
            JsonSerializer.SerializeToElement(await service.Search(
                new SeaSearch(status, scope, code, "BL-HISTORY", null, null, null, null, null, null)));
        async Task<long> Count(int status, string scope, int code) =>
            (await Search(status, scope, code)).GetProperty("total").GetInt64();

        Assert.Equal(1, await Count(10, "order", 0));
        Assert.Equal(0, await Count(20, "order", 0));
        await db.Sql($"UPDATE dbo.tb_Order_BaseInfo SET Statusi=20 WHERE Id={id}");
        Assert.Equal(1, await Count(20, "order", 10));
        await db.Sql($"UPDATE dbo.tb_Order_BaseInfo SET Statusi=99 WHERE Id={id}");
        Assert.Equal(1, await Count(99, "order", 99));
        await db.Sql($"""
            UPDATE dbo.tb_Order_BaseInfo SET Statusi=30,Status1=50 WHERE Id={id};
            UPDATE dbo.tb_OdrHy_Container SET Statusi=CASE WHEN ContainerNo='C1' THEN 25 ELSE 50 END WHERE OrderId={id};
            """);
        var result = await Search(30, "container", 30);
        Assert.Equal(1, result.GetProperty("total").GetInt64());
        Assert.Equal(50, result.GetProperty("items")[0].GetProperty("ContainerStatus").GetInt32());
        Assert.Equal(1, await Count(30, "container", 20));
        await db.Sql($"""
            UPDATE dbo.tb_Order_BaseInfo SET Statusi=90,Status1=90 WHERE Id={id};
            UPDATE dbo.tb_OdrHy_Container SET Statusi=100,ClosedAt=SYSUTCDATETIME(),SignedTime=SYSUTCDATETIME(),
                ReturnedTime=CASE WHEN ContainerNo='C1' THEN SYSUTCDATETIME() END WHERE OrderId={id};
            """);
        Assert.Equal(1, await Count(90, "order", 90));
        Assert.Equal(1, await Count(90, "container", 70));
        Assert.Equal(1, await Count(90, "container", 90));
        Assert.Equal(0, await Count(30, "container", 90));
        await Assert.ThrowsAsync<BusinessException>(() => Search(90, "history", 70));
        Assert.Equal("HYCG", JsonSerializer.SerializeToElement(await service.Options()).GetProperty("statuses")[0].GetProperty("Parts").GetString());
    }

    [SqlFact]
    public async Task ApprovalRequiresValidStateAndCurrentVersion()
    {
        await using var repo = new SeaRepository(db.Config, db.User);
        var service = new SeaOrderService(repo, db.User, db.Config);
        Assert.True(JsonSerializer.SerializeToElement(await service.Options()).GetProperty("canApprove").GetBoolean());
        var id = await service.SaveEditor(Draft("BL-STATE"));
        async Task<JsonElement> Header() => JsonSerializer.SerializeToElement(await service.Detail(id)).GetProperty("header");
        SeaCommand Command(string action, JsonElement header) =>
            new(Guid.NewGuid(), action, id, header.GetProperty("RowVer").GetString(), null, null, null, new());

        var pending = await Header();
        Assert.Equal(10, pending.GetProperty("Statusi").GetInt32());
        await Assert.ThrowsAsync<BusinessException>(() => service.Execute(Command("approve", pending)));
        await Assert.ThrowsAsync<BusinessException>(() => service.Execute(Command("submit", pending)));
        await service.Execute(Command("confirm", pending));
        Assert.Equal(20, (await Header()).GetProperty("Statusi").GetInt32());
        await Assert.ThrowsAsync<BusinessException>(() => service.Execute(Command("approve", pending)));
        await service.Execute(Command("approve", await Header()));
        Assert.Equal(30, (await Header()).GetProperty("Statusi").GetInt32());
        await service.Execute(Command("sendDocs", await Header()));
        var results = JsonSerializer.SerializeToElement(await service.Search(
            new SeaSearch(30, "all", null, "BL-STATE", null, null, null, null, null, null)));
        Assert.Equal(1, results.GetProperty("total").GetInt64());
        Assert.Equal(id, results.GetProperty("items")[0].GetProperty("OrderId").GetInt64());
    }
}
