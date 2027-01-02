using System.Text.Json;
using LinkWin.Api.Shared.Services;
using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;
using LinkWin.Dtos.Bzss.Base;
using LinkWin.Dtos.Bzss.Order;
using LinkWin.Repo.Base.Basc;
using LinkWin.Repo.Bzss.Order;
using LinkWin.Repository;
using LinkWin.Serv.Bzss.Order;
using LinkWin.Service;
using LinkWin.Service.Localization;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.DependencyInjection;

namespace LinkWin.IntegrationTests;

[Collection(nameof(TestDatabase))]
public class SeaOrderTests(TestDatabase db)
{
    private Task SetBillRequired(int id, bool required) =>
        db.Sql($"UPDATE dbo.tb_Order_ServiceAttn SET IsNeedful={(required ? 1 : 0)} WHERE OrderId={id} AND ServItemAttnId=11");

    [SqlFact]
    public async Task ServiceRestrictedStatusMatchesOnlyActiveProductComponents()
    {
        await using var repo = new SeaRepository(db.Config, db.User);
        async Task<bool> Applies(int product)
        {
            var statuses = await repo.RunTransactionAsync(() => repo.ReadFlowAsync(1, 1, product));
            return Convert.ToInt32(statuses.Single(x => Convert.ToInt32(x["Id"]) == 1)["Applicable"]) == 1;
        }

        try
        {
            await db.Sql("UPDATE dbo.tb_Base_Serv6Status SET ServItemId=2 WHERE Id=1");
            Assert.False(await Applies(1));
            Assert.True(await Applies(2));
            await db.Sql("UPDATE dbo.tb_Base_Serv4Item SET IsDeleted=1 WHERE Id=2");
            Assert.False(await Applies(2));
            await db.Sql("UPDATE dbo.tb_Base_Serv6Status SET ServItemId=0 WHERE Id=1");
            Assert.True(await Applies(1));
            Assert.True(await Applies(2));
        }
        finally
        {
            await db.Sql("UPDATE dbo.tb_Base_Serv4Item SET IsDeleted=0 WHERE Id=2; UPDATE dbo.tb_Base_Serv6Status SET ServItemId=1 WHERE Id=1");
        }
    }

    [SqlFact]
    public async Task CostSnapshotSurvivesTemplateChangesAndOnlyFollowsNewOrders()
    {
        await using var repo = new SeaRepository(db.Config, db.User);
        var service = new SeaOrderService(repo, db.User, db.Config, new CodexRepository(db.Orm, db.User));
        await db.Sql("""
            insert dbo.tb_Base_Serv6Status
              (Id,ServKindId,ServTypeId,StatusLevel,ObjectType,Statusi,Statuss,NameLtId,IsActived,IsDeleted)
              values(801,1,0,2,2,41,'Inspect',1,1,0);
            insert dbo.tb_Base_Serv4ItemCost(Id,ServStatusId,ServItemId,FeeItemId,PayType,IsRequired,IsDeleted,SortIndex) values
              (801,null,0,30,2,1,0,1),(802,801,1,31,1,1,0,2),(803,null,2,39,3,1,0,3);
            """);
        try
        {
            var input = Draft("BL-COST") with { Boxes = [], Goods = [] };
            var id = await service.SaveEditor(input);
            Assert.Equal(id, await service.SaveEditor(input));
            async Task<JsonElement> Read() => JsonSerializer.SerializeToElement(await service.Detail(id));
            async Task<SeaCommand> Command(string action, object values, int? index = null)
            {
                var d = await Read();
                JsonElement? b = index.HasValue ? d.GetProperty("boxes")[index.Value] : null;
                return new(Guid.NewGuid(),action,id,d.GetProperty("header").GetProperty("RowVer").GetString(),
                    b?.GetProperty("Id").GetInt32(), b?.GetProperty("RowVer").GetString(), null, Values(values));
            }
            var ticket = Assert.Single((await Read()).GetProperty("costs").EnumerateArray());
            Assert.Equal(id, ticket.GetProperty("ObjectId").GetInt32());
            Assert.Equal(0, ticket.GetProperty("ServStatusId").GetInt32());
            Assert.Equal(0, ticket.GetProperty("SupplierId").GetInt32());
            Assert.Equal("", ticket.GetProperty("Currency").GetString());
            Assert.Equal(0m, ticket.GetProperty("Amount").GetDecimal());
            await db.Sql("UPDATE dbo.tb_Base_Serv4ItemCost SET PayType=3 WHERE Id=802");
            foreach (var code in new[] { "A", "B" })
                await service.Execute(await Command("box", new { ContainerNo=code }));
            var rows = (await Read()).GetProperty("costs");
            Assert.Equal(3, rows.GetArrayLength());
            Assert.Equal(1, rows[1].GetProperty("PayFeeType").GetInt32());
            var wrongBox = (await Command("feeApply", new { SupplierId=12, Currency="SAR", Amount=11 }, 1))
                with { ItemId = rows[1].GetProperty("Id").GetInt32() };
            await Assert.ThrowsAsync<BusinessException>(() => service.Execute(wrongBox));
            await service.Execute(await Command("removeBox", new {}, 0));
            Assert.Equal(2, (await Read()).GetProperty("costs").GetArrayLength());
            var fee = await Command("fee", new { FeeItemId=30,PayFeeType=1,SupplierId=9,Currency="SAR",Amount=11 }, 0);
            await Assert.ThrowsAsync<BusinessException>(() => service.Execute(fee));
            fee = fee with { Values=Values(new { FeeItemId=30,PayFeeType=1,SupplierId=12,Currency="SAR",Amount=11 }) };
            await service.Execute(fee);
            var manual = (await Read()).GetProperty("costs")[2];
            Assert.Equal(0, manual.GetProperty("ServItemCostId").GetInt32());
            Assert.Equal(0, manual.GetProperty("ServStatusId").GetInt32());
            var temporary = await Command("feeApply", new { FeeItemId=30,PayFeeType=3,SupplierId=12,Currency="SAR",Amount=11,PayMethod="SADAD-ESAL" });
            await Assert.ThrowsAsync<BusinessException>(() => service.Execute(temporary));
            Assert.Equal(3, (await Read()).GetProperty("costs").GetArrayLength());
            temporary = temporary with { Values=Values(new { FeeItemId=30,PayFeeType=3,SupplierId=12,Currency="SAR",Amount=11,PayMethod="SADAD-ESAL",SadadNo="00123" }) };
            await service.Execute(temporary);
            await service.Execute(temporary);
            var applied = Assert.Single((await Read()).GetProperty("costs").EnumerateArray(), x => x.GetProperty("CostStatusi").GetInt32() == 1);
            Assert.Equal("00123", applied.GetProperty("SadadNo").GetString());
            Assert.Equal(0, applied.GetProperty("ServItemCostId").GetInt32());
            var remove = await Command("removeBox", new {}, 0);
            await Assert.ThrowsAsync<BusinessException>(() => service.Execute(remove));
            await db.Sql($"UPDATE dbo.tb_Order_TrackingInfo SET AfterJson=N'{{}}' WHERE OrderId={id} AND EventCode='create'");
            await service.Execute(await Command("box", new { ContainerNo="C" }));
            Assert.Equal(4, (await Read()).GetProperty("costs").GetArrayLength());
        }
        finally
        {
            await db.Sql("DELETE FROM dbo.tb_Base_Serv4ItemCost WHERE Id BETWEEN 801 AND 803; DELETE FROM dbo.tb_Base_Serv6Status WHERE Id=801");
        }
    }

    [SqlFact]
    public async Task ConfiguredFlowWaitsForEveryContainer()
    {
        await using var repo = new SeaRepository(db.Config, db.User);
        var service = new SeaOrderService(repo, db.User, db.Config, new CodexRepository(db.Orm, db.User));
        await db.Sql("""
            INSERT dbo.tb_Base_Serv6Status
                (Id,ServKindId,ServTypeId,StatusLevel,ObjectType,Statusi,Statuss,NameLtId,DisColor,IsActived,
                 IsVisibled,IsFinished,SortIndex,IsDeleted,ParentId,NxStatusiY,NxStatusiN,CanCancel) VALUES
                (101,1,0,1,1,1,'Pending',1,'blue',1,1,0,1,0,0,2,9,1),
                (110,1,0,2,1,10,'Pending',1,'blue',1,1,0,1,0,101,20,90,1),
                (102,1,0,1,1,2,'PendingDocs',1,'blue',1,1,0,2,0,0,3,9,1),
                (120,1,0,2,1,20,'PendingDocs',1,'blue',1,1,0,2,0,102,30,90,1),
                (103,1,0,1,1,3,'PendingDecl',1,'blue',1,1,0,3,0,0,4,9,1),
                (130,1,0,2,1,30,'PendingOpen',1,'blue',1,1,0,3,0,103,31,90,1),
                (131,1,0,2,1,31,'PendingDecl',1,'blue',1,1,0,4,0,103,40,90,1),
                (104,1,0,1,2,4,'Executing',1,'blue',1,1,0,4,0,0,8,0,0),
                (140,1,0,2,2,40,'Clearing',1,'blue',1,1,0,5,0,104,41,0,0),
                (141,1,0,2,2,41,'Inspect',1,'blue',1,1,0,6,0,104,42,90,0),
                (142,1,0,2,2,42,'PendingPick',1,'blue',1,1,0,7,0,104,43,0,0),
                (143,1,0,2,2,43,'Storage',1,'blue',1,1,0,8,0,104,44,0,0),
                (144,1,0,2,2,44,'Delivery',1,'blue',1,1,0,9,0,104,45,0,0),
                (145,1,0,2,2,45,'Signed',1,'blue',1,1,0,10,0,104,80,0,0),
                (108,1,0,1,2,8,'Completed',1,'blue',1,1,1,5,0,0,0,0,0),
                (180,1,0,2,2,80,'Returned',1,'blue',1,1,1,11,0,108,0,0,0),
                (109,1,0,1,1,9,'Canceled',1,'blue',1,1,1,6,0,0,0,0,0),
                (190,1,0,2,1,90,'Canceled',1,'blue',1,1,1,12,0,109,0,0,0)
            """);
        try
        {
            var id = await service.SaveEditor(Draft("BL-FLOW"));
            async Task<JsonElement> Read() => JsonSerializer.SerializeToElement(await service.Detail(id));
            async Task<SeaCommand> Command(string action, int? index = null)
            {
                var d = await Read();
                var h = d.GetProperty("header");
                JsonElement? box = index is int i ? d.GetProperty("boxes")[i] : null;
                return new SeaCommand(Guid.NewGuid(), action, id, h.GetProperty("RowVer").GetString(),
                    box?.GetProperty("Id").GetInt32(), box?.GetProperty("RowVer").GetString(), null, Values(new { Reason = "test" }));
            }
            async Task Check(int primary, int stage)
            {
                var detail = await Read();
                var h = detail.GetProperty("header");
                Assert.Equal(primary, h.GetProperty("Status1i").GetInt32());
                Assert.Equal(stage, h.GetProperty("Status2i").GetInt32());
                Assert.Equal(100 + primary, h.GetProperty("Status1Id").GetInt32());
                Assert.Equal(100 + stage, h.GetProperty("Status2Id").GetInt32());
                foreach (var box in detail.GetProperty("boxes").EnumerateArray())
                {
                    var value = box.GetProperty("Status2i").GetInt32();
                    if (value == 0) Assert.Equal(JsonValueKind.Null, box.GetProperty("Status2Id").ValueKind);
                    else Assert.Equal(100 + value, box.GetProperty("Status2Id").GetInt32());
                }
            }
            await Check(1,10);
            var blocked = await Command("confirm");
            var missingSubmit = await Assert.ThrowsAsync<BusinessException>(() => service.Execute(blocked));
            Assert.Contains("必传附件：Bill", missingSubmit.Message);
            await Check(1,10);
            await SetBillRequired(id, false);
            await service.Execute(await Command("confirm"));
            await Check(2,20);
            await db.Sql($"UPDATE dbo.tb_Order_ServiceAttn SET IsUpload=1,FormFileId=101,IsAudit=1,AuditResult=1 WHERE OrderId={id} AND ServItemAttnId=11");
            var sendBack = await Command("returnDocs");
            await Assert.ThrowsAsync<BusinessException>(() => service.Execute(sendBack with { Values = Values(new { Reason = " " }) }));
            await Assert.ThrowsAsync<BusinessException>(() => service.Execute(sendBack with { RowVer = "stale" }));
            var perBox = await Command("returnDocs", 0);
            await Assert.ThrowsAsync<BusinessException>(() => service.Execute(perBox));
            await Check(2,20);
            await service.Execute(sendBack);
            await service.Execute(sendBack);
            await Check(1,10);
            var returned = await Read();
            var file = Assert.Single(returned.GetProperty("files").EnumerateArray());
            Assert.Equal(101, file.GetProperty("FormFileId").GetInt32());
            Assert.Equal(1, file.GetProperty("AuditResult").GetInt32());
            var log = Assert.Single(returned.GetProperty("events").EnumerateArray(),
                e => e.GetProperty("EventCode").GetString() == "returnDocs");
            Assert.Equal("test", log.GetProperty("Remark").GetString());
            Assert.Equal(20, log.GetProperty("FromStatus").GetInt32());
            Assert.Equal(10, log.GetProperty("ToStatus").GetInt32());
            var invalidReturn = await Command("returnDocs");
            await Assert.ThrowsAsync<BusinessException>(() => service.Execute(invalidReturn));
            await service.Execute(await Command("confirm"));
            await Check(2,20);
            await db.Sql("UPDATE dbo.tb_Auth_User SET IsAdmin=1 WHERE Id=1");
            await service.Execute(await Command("rollback"));
            await Check(1,10);
            var pendingUndo = await Command("rollback");
            await Assert.ThrowsAsync<BusinessException>(() => service.Execute(pendingUndo));
            await service.Execute(await Command("confirm"));
            await service.Execute(await Command("advanceN"));
            await Check(9,90);
            var cancelledUndo = await Command("rollback");
            await Assert.ThrowsAsync<BusinessException>(() => service.Execute(cancelledUndo));
            await db.Sql("UPDATE dbo.tb_Auth_User SET IsAdmin=0 WHERE Id=1");
            await db.Sql("""
                insert dbo.tb_Base_Serv4ItemCost(Id,ServStatusId,ServItemId,FeeItemId,PayType,IsRequired,IsDeleted,SortIndex) values
                    (811,null,1,30,2,1,0,1),(812,140,1,31,1,1,0,2),(813,131,1,39,3,1,0,3);
                """);
            id = await service.SaveEditor(Draft("BL-FLOW-Y"));
            async Task<SeaCommand> CostCommand(string action, int? index, int rule)
            {
                var command = await Command(action, index);
                var cost = Assert.Single((await Read()).GetProperty("costs").EnumerateArray(),
                    r => r.GetProperty("ServItemCostId").GetInt32() == rule &&
                    r.GetProperty("ObjectId").GetInt32() == (command.ContainerId ?? id));
                return command with { ItemId = cost.GetProperty("Id").GetInt32(),
                    Values = Values(new { SupplierId = 12, Currency = "sar", Amount = 42.25m, PayMethod = "Cash", Reason = "retry" }) };
            }
            Assert.Equal(4, (await Read()).GetProperty("costs").GetArrayLength());
            await SetBillRequired(id, false);
            await service.Execute(await Command("confirm"));
            await SetBillRequired(id, true);
            var review = (await Command("passDocs")) with { Values = Values(new { ClearanceMode = 1, CustAgentId = 9 }) };
            var missing = await Assert.ThrowsAsync<BusinessException>(() => service.Execute(review));
            Assert.Contains("Bill", missing.Message);
            await Check(2,20);
            await db.Sql($"UPDATE dbo.tb_Order_ServiceAttn SET IsNeedful=0,IsUpload=1,FormFileId=101,IsAudit=1,AuditResult=2 WHERE OrderId={id}");
            var rejected = await Assert.ThrowsAsync<BusinessException>(() => service.Execute(review));
            Assert.Equal("有文件审核未通过，请退回资料上传", rejected.Message);
            await Check(2,20);
            await db.Sql($"UPDATE dbo.tb_Order_ServiceAttn SET AuditResult=1 WHERE OrderId={id}");
            await Assert.ThrowsAsync<BusinessException>(() => service.Execute(review with
                { Values = Values(new { ClearanceMode = 1, CustAgentId = 888 }) }));
            await Check(2,20);
            await db.Sql("INSERT dbo.vw_Base_SuppCustAgent VALUES (77,'AG2',9)");
            await service.Execute(review with { Values = Values(new { ClearanceMode = 2, CustAgentId = 77 }) });
            Assert.Equal(77, (await Read()).GetProperty("header").GetProperty("CustAgentId").GetInt32());
            Assert.Equal(2, (await Read()).GetProperty("bill").GetProperty("ClearanceMode").GetInt32());
            await Check(3,30);
            // 后续阶段使用原始的未上传快照，避免把模拟文件 101 带进跨库归属校验。
            await db.Sql($"UPDATE dbo.tb_Order_ServiceAttn SET IsUpload=0,FormFileId=0,IsAudit=0,AuditResult=NULL WHERE OrderId={id} AND FormFileId=101");
            var undo = await Command("rollback");
            await Assert.ThrowsAsync<BusinessException>(() => service.Execute(undo));
            await db.Sql("INSERT dbo.tb_Auth_AppsUser VALUES(1,1,1,0,null,null)");
            await service.Execute(undo);
            await service.Execute(undo);
            await Check(2,20);
            await service.Execute((await Command("passDocs")) with { Values = review.Values });
            var manualId = id;
            id = await service.SaveEditor(Draft("BL-POLL"));
            await SetBillRequired(id, false);
            await service.Execute(await Command("confirm"));
            await db.Sql($"UPDATE dbo.tb_Order_ServiceAttn SET IsNeedful=0 WHERE OrderId={id}");
            await service.Execute((await Command("passDocs")) with { Values = Values(new { ClearanceMode = 1, CustAgentId = 9 }) });
            await JobsTests.Poll(db, id, (await Command("masar")).RowVer!);
            await Check(3,31);
            Assert.All((await Read()).GetProperty("boxes").EnumerateArray(), b => Assert.Equal(0, b.GetProperty("Status2i").GetInt32()));
            id = manualId;
            await Check(3,30);
            var masar = (await Command("masar")) with { Values = Values(new { MasarSeenAt = "2026-01-02T00:00:00Z" }) };
            await service.Execute(masar);
            await Check(3,31);
            Assert.All((await Read()).GetProperty("boxes").EnumerateArray(), b => Assert.Equal(0, b.GetProperty("Status2i").GetInt32()));
            await service.Execute(await Command("rollback"));
            await Check(3,30);
            await db.Sql($"IF NOT EXISTS(SELECT 1 FROM dbo.tb_Order_Waybill WHERE OrderId={id} AND MasarSeenAt IS NOT NULL AND MasarPaused=1) THROW 50000,'not paused',1");
            await service.Execute((await Command("masar")) with { Values = masar.Values });
            var repeat = (await Command("masar")) with { Values = masar.Values };
            await Assert.ThrowsAsync<BusinessException>(() => service.Execute(repeat));
            await db.Sql($"UPDATE dbo.tb_Order_ServiceAttn SET ServStatusId=131,IsNeedful=1 WHERE OrderId={id}");
            var declaration = (await Command("declare")) with
            {
                Values = Values(new { DeclarationNo = "D-FLOW-Y", SubmittedAt = "2026-01-02T02:00:00Z" })
            };
            var missingForBill = await Assert.ThrowsAsync<BusinessException>(() => service.Execute(declaration));
            Assert.Contains("Bill", missingForBill.Message);
            await Check(3,31);
            await db.Sql($"UPDATE dbo.tb_Order_ServiceAttn SET IsNeedful=0 WHERE OrderId={id}");
            var feeBlocked = await Assert.ThrowsAsync<BusinessException>(() => service.Execute(declaration));
            Assert.Contains("必缴费用", feeBlocked.Message);
            var apply = await CostCommand("feeApply", null, 813);
            await Assert.ThrowsAsync<BusinessException>(() => service.Execute(apply with { Action = "feeCustomer" }));
            await service.Execute(apply);
            await service.Execute(apply);
            await service.Execute(await CostCommand("feeReturn", null, 813));
            await service.Execute(await CostCommand("feeApply", null, 813));
            await service.Execute(await CostCommand("feeApprove", null, 813));
            await service.Execute(await CostCommand("feePaid", null, 813));
            await db.Sql($"IF (SELECT COUNT(*) FROM dbo.tb_Order_PaymentApply WHERE OrderId={id} AND Statusi IN (3,4))<>2 THROW 50001,'payment history lost',1");
            await service.Execute(declaration with { RowVer = (await Command("declare")).RowVer });
            await Check(4,40);
            await service.Execute(await Command("rollback"));
            await Check(3,31);
            Assert.All((await Read()).GetProperty("boxes").EnumerateArray(), b => Assert.Equal(0, b.GetProperty("Status2i").GetInt32()));
            await service.Execute((await Command("declare")) with { Values = declaration.Values });
            var invalid = await Command("advanceN",0);
            await Assert.ThrowsAsync<BusinessException>(() => service.Execute(invalid));
            var first = await Command("advanceY",0);
            await db.Sql($"UPDATE dbo.tb_Order_ServiceAttn SET ServStatusId=140,IsNeedful=1,NeAudit=0 WHERE OrderId={id}");
            var missingForBox = await Assert.ThrowsAsync<BusinessException>(() => service.Execute(first));
            Assert.Contains("Bill", missingForBox.Message);
            await Check(4,40);
            await db.Sql($"UPDATE dbo.tb_Order_ServiceAttn SET ServStatusId=NULL,IsNeedful=0,NeAudit=1 WHERE OrderId={id}");
            foreach (var index in new[] { 0, 1 })
            {
                var advancing = await Command("advanceY", index);
                var blockedCost = await Assert.ThrowsAsync<BusinessException>(() => service.Execute(advancing));
                Assert.Contains("必缴费用", blockedCost.Message);
                await service.Execute(await CostCommand("feeApply", index, 812));
                await service.Execute(await CostCommand("feeApprove", index, 812));
                await service.Execute(await CostCommand("feePaid", index, 812));
                if (index == 0)
                {
                    first = await Command("advanceY",0);
                    await service.Execute(first);
                    await service.Execute(first);
                }
            }
            await Check(4,40);
            await service.Execute(await Command("advanceY",0));
            await Check(4,40);
            await service.Execute(await Command("advanceY",1));
            await Check(4,41);
            await service.Execute(await Command("rollback"));
            await Check(4,40);
            Assert.Equal(42, (await Read()).GetProperty("boxes")[0].GetProperty("Status2i").GetInt32());
            await service.Execute(await Command("rollback"));
            await Check(4,40);
            Assert.Equal(41, (await Read()).GetProperty("boxes")[0].GetProperty("Status2i").GetInt32());
            await service.Execute(await Command("advanceY",0));
            await service.Execute(await Command("advanceY",1));
            var filtered = JsonSerializer.SerializeToElement(await service.Search(
                new SeaSearch(4, "container", 42, "BL-FLOW-Y", null, null, null, null, null, null)));
            Assert.Equal(1, filtered.GetProperty("total").GetInt64());
            var result = filtered.GetProperty("items")[0];
            Assert.Equal("CUSTOMER", result.GetProperty("CustomerCode").GetString());
            Assert.Equal(104, result.GetProperty("Status1Id").GetInt32());
            Assert.Equal(141, result.GetProperty("Status2Id").GetInt32());
            Assert.Equal(142, result.GetProperty("ContainerStatusId").GetInt32());
            await service.Execute(await Command("advanceY",1));
            await Check(4,42);
            foreach (var next in new[]{43,44,45,80})
            {
                await service.Execute(await Command("advanceY",0));
                await Check(4,next==80?45:next-1);
                if (next == 80)
                {
                    var last = await Command("advanceY",1);
                    Assert.Contains("必缴费用", (await Assert.ThrowsAsync<BusinessException>(() => service.Execute(last))).Message);
                    await service.Execute(await CostCommand("feeCustomer", null, 811));
                }
                await service.Execute(await Command("advanceY",1));
                await Check(next==80?8:4,next);
            }
            var closed = await Command("rollback");
            await Assert.ThrowsAsync<BusinessException>(() => service.Execute(closed));
        }
        finally { await db.Sql("UPDATE dbo.tb_Auth_User SET IsAdmin=0 WHERE Id=1; DELETE FROM dbo.tb_Auth_AppsUser; DELETE FROM dbo.tb_Order_MasarOwner; DELETE FROM dbo.tb_Base_Serv4ItemCost WHERE Id BETWEEN 811 AND 813; DELETE FROM dbo.tb_Base_Serv6Status WHERE Id BETWEEN 101 AND 190"); }
    }

    [Theory]
    [InlineData(256)]
    [InlineData(255)]
    public void StatusValueAcceptsInt32(int value)
    {
        var json = JsonSerializer.Serialize(new { Statusi = value });
        Assert.Equal(value, JsonSerializer.Deserialize<Serv6StatusCreateDto>(json)!.Statusi);
        Assert.Equal(value, JsonSerializer.Deserialize<Serv6StatusUpdateDto>(json)!.Statusi);
    }

    [Theory]
    [InlineData("{}")]
    [InlineData("{\"Statusi\":null}")]
    [InlineData("{\"Statusi\":2147483648}")]
    [InlineData("{\"Statusi\":1.5}")]
    public void StatusValueRejectsInvalidInput(string json)
    {
        Assert.Throws<JsonException>(() => JsonSerializer.Deserialize<Serv6StatusCreateDto>(json));
        Assert.Throws<JsonException>(() => JsonSerializer.Deserialize<Serv6StatusUpdateDto>(json));
    }

    private static Dictionary<string, JsonElement> Values(object input) =>
        JsonSerializer.SerializeToElement(input).Deserialize<Dictionary<string, JsonElement>>()!;

    private static SeaEditor Draft(string bill) => new(Guid.NewGuid(), 0, null,
        Values(new { CustomerId = 1, ServTypeId = 1, ServNameId = 1, CustAgentId = 9, OrderDate = "2026-01-02" }),
        Values(new { WaybillNo = bill, ConsigneeId = 1, CustomsPortId = 3, BrokerAuthCode = "AUTH", ShipperName = "ACME Co., Ltd." }),
        Values(new { InvoiceNo = "INV", ExporterName = "Acme Co., Ltd.", Currency = "SAR", TtlAmount = 120 }),
        [new(-1, null, null, Values(new { ContainerNo = " c1 " })),
         new(-2, null, null, Values(new { ContainerNo = "C2" }))],
        [new(-3, -1, null, Values(new { GoodsName = "A", Currency = "SAR", Amount = 120 }))],
        [], []);

    private sealed class OrderTexts : ILanguageStore
    {
        public Task<IReadOnlyList<LanguageOption>> OptionsAsync(CancellationToken ct) =>
            Task.FromResult<IReadOnlyList<LanguageOption>>([LanguageResourceService.Chinese]);

        public Task<List<TranslationRow>> ReadAsync(LangAreaType type, int[]? ids, int? appsId, CancellationToken ct) =>
            Task.FromResult(new List<TranslationRow>
            {
                new(1757, 1, "Base.Serv5Attn", "Bill", "提单B/L", "en", "Bill of Lading"),
                new(12, 1, "Base.Supplier", "Name.12", "测试船公司", "en", "Carrier"),
                new(12, 1, "Base.Supplier", "Name.12", "测试船公司", "ar", "شركة الشحن"),
                new(9, 1, "Base.Supplier", "Name.9", "测试代理", "en", "Agent")
            }.Where(row => ids?.Contains(row.Id) == true).ToList());

        public Task<List<int>> SearchAsync(int areaId, string keyword, CancellationToken ct) => throw new NotSupportedException();
        public Task<T> WriteAsync<T>(Func<ILanguageWriteSession, Task<T>> work, CancellationToken ct, bool business = false) =>
            throw new NotSupportedException();
    }

    [SqlFact]
    public async Task RemovingAuditUploadKeepsTemplateAndResetsReview()
    {
        await using var repo = new SeaRepository(db.Config, db.User);
        using var cache = new MemoryCache(new MemoryCacheOptions());
        var language = new LanguageContext();
        var texts = new LanguageResourceService(new OrderTexts(), language, new LanguageCache(cache));
        var service = new SeaOrderService(repo, db.User, db.Config, new CodexRepository(db.Orm, db.User), texts);
        var id = await service.SaveEditor(Draft("BL-AUDIT-DOC"));
        var detail = JsonSerializer.SerializeToElement(await service.Detail(id));
        var file = Assert.Single(detail.GetProperty("files").EnumerateArray());
        Assert.Equal("Bill", file.GetProperty("AttnType").GetString());
        Assert.Equal("提单B/L", file.GetProperty("AttnName").GetString());
        Assert.Equal("提单B/L", detail.GetProperty("documents")[0].GetProperty("AttnName").GetString());
        Assert.False(file.TryGetProperty("NameLtId", out _));
        Assert.False(file.TryGetProperty("NameLtCn", out _));
        var key = file.GetProperty("Id").GetInt32();
        var version = detail.GetProperty("header").GetProperty("RowVer").GetString()!;
        var input = new SeaOrderAttachment(Guid.NewGuid(), id, version, key, null);
        await Assert.ThrowsAsync<BusinessException>(() => service.SaveAttachment(input));
        async Task Set(Row fields) => await repo.RunTransactionAsync(async () =>
        {
            await repo.Update("tb_Order_ServiceAttn", id, key, fields);
            return true;
        });
        await Set(new Row {
            ["IsUpload"] = true, ["FormFileId"] = 91L, ["FileNameO"] = "old.pdf",
            ["UploadTime"] = DateTime.UtcNow, ["IsAudit"] = true, ["AuditResult"] = 1,
            ["IsExtract"] = true, ["NeAudit"] = false
        });
        await Assert.ThrowsAsync<BusinessException>(() => service.SaveAttachment(input));
        await Set(new Row { ["NeAudit"] = true, ["IsQuoted"] = true });
        await Assert.ThrowsAsync<BusinessException>(() => service.SaveAttachment(input));
        await Set(new Row { ["IsQuoted"] = false });
        await Assert.ThrowsAsync<BusinessException>(() => service.SaveAttachment(input with { AttachmentId = -1 }));
        language.Current = new(1, "en", "English", false, false);
        var result = JsonSerializer.SerializeToElement(await service.SaveAttachment(input));
        var updated = result.GetProperty("file");
        Assert.Equal("Bill", updated.GetProperty("AttnType").GetString());
        Assert.Equal("Bill of Lading", updated.GetProperty("AttnName").GetString());
        Assert.False(updated.TryGetProperty("NameLtId", out _));
        Assert.NotEqual(version, result.GetProperty("rowVer").GetString());
        Assert.Equal(key, updated.GetProperty("Id").GetInt32());
        Assert.Equal(11, updated.GetProperty("ServItemAttnId").GetInt32());
        Assert.False(updated.GetProperty("IsUpload").GetBoolean());
        Assert.False(updated.GetProperty("IsAudit").GetBoolean());
        Assert.False(updated.GetProperty("IsExtract").GetBoolean());
        Assert.Equal(0, updated.GetProperty("FormFileId").GetInt32());
        foreach (var name in new[] { "FileNameO", "UploadTime", "AuditResult" })
            Assert.Equal(JsonValueKind.Null, updated.GetProperty(name).ValueKind);
        await Assert.ThrowsAsync<BusinessException>(() => service.SaveAttachment(input with { FormFileId = 91 }));
    }

    [SqlFact]
    public async Task GeneralAttachmentsApplyOncePerProductAndStayWithinKind()
    {
        await using var local = new TestDatabase();
        await local.InitializeAsync();
        await local.Sql("""
            INSERT dbo.tb_Base_Serv5Attn (Id,ServKindId,AttnType,NeExtract)
            VALUES(31,1,'SeaGeneral',0),(32,2,'AirGeneral',0),(33,1,'Deleted',0);
            INSERT dbo.tb_Base_Serv4ItemAttn (Id,ServKindId,ServItemId,ServAttnId,IsNeedful,NeAudit,IsDeleted,SortIndex)
            VALUES(31,1,0,31,1,0,0,1),(32,2,0,32,1,0,0,1),(33,1,0,33,1,0,1,1);
            """);
        await using var repo = new SeaRepository(local.Config, local.User);
        var service = new SeaOrderService(repo, local.User, local.Config, new CodexRepository(local.Orm, local.User));
        var input = Draft("BL-GENERAL");
        input.Values["ServNameId"] = JsonSerializer.SerializeToElement(2);
        var id = await service.SaveEditor(input);
        var detail = JsonSerializer.SerializeToElement(await service.Detail(id));
        var templates = detail.GetProperty("files").EnumerateArray().Select(x => x.GetProperty("ServItemAttnId").GetInt32());
        Assert.Equal(new[] { 11, 21, 31 }, templates.Order());
    }

    [SqlFact]
    public async Task SpecificSubtypeOverridesGeneralAttachmentWithoutLosingFiles()
    {
        await using var local = new TestDatabase();
        await local.InitializeAsync();
        await local.Sql("""
            INSERT dbo.tb_Base_Serv4ItemAttn
                (Id,ServKindId,ServItemId,ServTypeId,ServAttnId,ServStatusId,IsNeedful,NeAudit,IsDeleted,SortIndex)
            VALUES(31,1,1,1,11,1,1,1,0,1);
            """);
        await using var repo = new SeaRepository(local.Config, local.User);
        var service = new SeaOrderService(repo, local.User, local.Config, new CodexRepository(local.Orm, local.User));
        var id = await service.SaveEditor(Draft("BL-SUBTYPE"));
        await local.Sql($"UPDATE dbo.tb_Order_ServiceAttn SET NeExtract=0 WHERE OrderId={id}");
        async Task<JsonElement[]> Files() => JsonSerializer.SerializeToElement(await service.Detail(id))
            .GetProperty("files").EnumerateArray().ToArray();
        var selected = Assert.Single(await Files());
        Assert.Equal(31, selected.GetProperty("ServItemAttnId").GetInt32());
        Assert.Equal(11, selected.GetProperty("ServAttnId").GetInt32());
        Assert.Equal(1, selected.GetProperty("ServStatusId").GetInt32());
        Assert.Equal("BL", selected.GetProperty("OcrAction").GetString());
        Assert.True(selected.GetProperty("NeExtract").GetBoolean());
        await repo.RunTransactionAsync(async () =>
        {
            Assert.Empty(await repo.MissingRequiredDocumentsAsync(id));
            Assert.Single(await repo.MissingRequiredDocumentsAsync(id, 1, 0, false));
            await repo.Update("tb_Order_ServiceAttn", id, selected.GetProperty("Id").GetInt32(),
                new Row { ["IsUpload"] = true, ["FormFileId"] = 200L });
            await repo.SyncAttachmentsAsync(id, 1, 2);
            Assert.Single(await repo.MissingRequiredDocumentsAsync(id));
            return true;
        });
        var files = await Files();
        var history = Assert.Single(files, row => !row.GetProperty("IsApplicable").GetBoolean());
        Assert.Equal(200, history.GetProperty("FormFileId").GetInt32());
        Assert.Null(history.GetProperty("OcrAction").GetString());
        var active = Assert.Single(files, row => row.GetProperty("IsApplicable").GetBoolean());
        Assert.Equal(11, active.GetProperty("ServItemAttnId").GetInt32());
        Assert.Equal("BL", active.GetProperty("OcrAction").GetString());
        await local.Sql("UPDATE dbo.tb_Base_Serv5Attn SET IsActived=0 WHERE Id=11");
        Assert.All(await Files(), row =>
        {
            Assert.Null(row.GetProperty("OcrAction").GetString());
            Assert.False(row.GetProperty("NeExtract").GetBoolean());
        });
    }

    [SqlFact]
    public async Task AttachmentsFollowProductAndKeepContainerProofSeparate()
    {
        await using var repo = new SeaRepository(db.Config, db.User);
        var service = new SeaOrderService(repo, db.User, db.Config, new CodexRepository(db.Orm, db.User));
        var input = Draft("BL-ATTN");
        var id = await service.SaveEditor(input);
        Assert.Equal(id, await service.SaveEditor(input));
        async Task<JsonElement> Detail() => JsonSerializer.SerializeToElement(await service.Detail(id));
        var detail = await Detail();
        var bill = Assert.Single(detail.GetProperty("files").EnumerateArray());
        Assert.Equal(11, bill.GetProperty("ServItemAttnId").GetInt32());
        Assert.Equal("Bill", bill.GetProperty("AttnType").GetString());
        Assert.Equal("Bill", bill.GetProperty("AttnName").GetString());
        Assert.True(bill.GetProperty("IsNeedful").GetBoolean());
        Assert.True(detail.GetProperty("documents")[0].GetProperty("IsNeedful").GetBoolean());
        Assert.True(bill.GetProperty("NeExtract").GetBoolean());
        Assert.False(bill.GetProperty("IsUpload").GetBoolean());
        Assert.Equal(0, bill.GetProperty("FormFileId").GetInt32());
        async Task Change(int product)
        {
            var values = Draft("BL-ATTN").Values;
            values["ServNameId"] = JsonSerializer.SerializeToElement(product);
            await service.SaveEditor(input with {
                OrderId = id, RequestId = Guid.NewGuid(), RowVer = detail.GetProperty("header").GetProperty("RowVer").GetString(),
                Values = values, Bill = null, Invoice = null, Boxes = [], Goods = []
            });
            detail = await Detail();
        }
        await Change(2);
        Assert.Equal(2, detail.GetProperty("files").GetArrayLength());
        await Change(1);
        Assert.Single(detail.GetProperty("files").EnumerateArray());
        await Change(2);
        var proof = detail.GetProperty("files")[1];
        Assert.False(proof.GetProperty("IsNeedful").GetBoolean());
        Assert.Equal(21, proof.GetProperty("ServItemAttnId").GetInt32());
        Assert.False(proof.TryGetProperty("DirtType", out _));
        var box = detail.GetProperty("boxes")[0].GetProperty("Id").GetInt32();
        var other = detail.GetProperty("boxes")[1].GetProperty("Id").GetInt32();
        var proofId = proof.GetProperty("Id").GetInt32();
        await repo.RunTransactionAsync(async () =>
        {
            await repo.Update("tb_Order_ServiceAttn", id, proofId, new Row { ["IsUpload"] = true, ["FormFileId"] = 100L });
            await repo.Insert("tb_Order_TrackingInfo", new Row
            {
                ["OrderId"] = id, ["ContainerId"] = box, ["Source"] = "BZSS", ["EventCode"] = "file",
                ["AfterJson"] = JsonSerializer.Serialize(new { Id = proofId }), ["OperatorId"] = 1,
                ["OccurredAt"] = DateTime.UtcNow, ["RequestId"] = Guid.NewGuid().ToString()
            });
            Assert.True(await repo.HasContainerServicesAsync(box));
            await repo.Update("tb_Order_ServiceAttn", id, proofId, new Row { ["IsNeedful"] = true, ["ServStatusId"] = 140, ["NeAudit"] = false });
            Assert.Single(await repo.MissingRequiredDocumentsAsync(id, 140, other, false));
            Assert.False(await repo.HasContainerServicesAsync(other));
            await repo.ReviewDocumentsAsync(id, 1, "OK");
            return true;
        });
        detail = await Detail();
        var files = detail.GetProperty("files");
        Assert.Equal(box, files[1].GetProperty("ContainerId").GetInt32());
        Assert.False(files[1].GetProperty("IsAudit").GetBoolean());
        Assert.False(files[0].GetProperty("IsAudit").GetBoolean());
        await Change(1);
        Assert.Equal(2, detail.GetProperty("files").GetArrayLength());
    }

    [SqlFact]
    public async Task WaybillKeepsItsOwnIdentityAndOnlyOneActiveRow()
    {
        await using var repo = new SeaRepository(db.Config, db.User);
        var service = new SeaOrderService(repo, db.User, db.Config, new CodexRepository(db.Orm, db.User));
        var id = await service.SaveEditor(Draft("BL-ORIGINAL"));
        async Task<JsonElement> Detail() => JsonSerializer.SerializeToElement(await service.Detail(id));
        var detail = await Detail();
        var original = detail.GetProperty("bill").GetProperty("Id").GetInt32();
        var duplicate = await Assert.ThrowsAsync<Microsoft.Data.SqlClient.SqlException>(() =>
            db.Sql($"INSERT dbo.tb_Order_Waybill (OrderId,CreatorId,CreatorNic) VALUES ({id},1,'test')"));
        Assert.Equal(2601, duplicate.Number);
        await db.Sql($"UPDATE dbo.tb_Order_Waybill SET IsDeleted=1 WHERE Id={original}");
        async Task SaveBill(string number)
        {
            await service.Execute(new SeaCommand(Guid.NewGuid(), "bill", id,
                detail.GetProperty("header").GetProperty("RowVer").GetString(), null, null, null,
                Values(new { WaybillNo = number, ConsigneeId = 1, CustomsPortId = 3, BrokerAuthCode = "AUTH" })));
            detail = await Detail();
        }
        await SaveBill("BL-REPLACEMENT");
        var replacement = detail.GetProperty("bill").GetProperty("Id").GetInt32();
        Assert.NotEqual(original, replacement);
        await SaveBill("BL-UPDATED");
        var bill = detail.GetProperty("bill");
        Assert.Equal(replacement, bill.GetProperty("Id").GetInt32());
        Assert.Equal(id, bill.GetProperty("OrderId").GetInt32());
        Assert.Equal("BL-UPDATED", bill.GetProperty("WaybillNo").GetString());
    }

    [SqlFact]
    public async Task BatchSearchSeparatesOrderAndContainerNumbers()
    {
        await using var repo = new SeaRepository(db.Config, db.User);
        var service = new SeaOrderService(repo, db.User, db.Config, new CodexRepository(db.Orm, db.User));
        var id = await service.SaveEditor(Draft("BL-BATCH") with
        {
            Boxes = [new(-1, null, null, Values(new { ContainerNo = "BOX-A" })),
                     new(-2, null, null, Values(new { ContainerNo = "BOX-B" }))]
        });
        await db.Sql($"UPDATE dbo.tb_Order_BaseInfo SET Status1i=4,Status2i=40 WHERE Id={id}; UPDATE dbo.tb_OdrHy_Container SET Status2i=40 WHERE OrderId={id}");
        var query = new SeaSearch(null, "all", null, "X;BL-BATCH；Y", null, null, null, null, null, null,
            ContainerNumbers: "X，BOX-A\nBOX-B,BOX-A");
        async Task<JsonElement> Search(SeaSearch q) => JsonSerializer.SerializeToElement(await service.Search(q));
        var result = await Search(query);
        Assert.Equal(1, result.GetProperty("total").GetInt64());
        Assert.Equal(1, result.GetProperty("primary")[0].GetProperty("Qty").GetInt32());
        Assert.Equal(2, result.GetProperty("counts")[0].GetProperty("Qty").GetInt32());
        var orderNo = result.GetProperty("items")[0].GetProperty("OrderNo").GetString();
        var byBox = query with { Scope = "container", Code = 40, Numbers = orderNo, ContainerNumbers = "X\tBOX-B、Y" };
        var boxes = await Search(byBox);
        Assert.Equal(1, boxes.GetProperty("total").GetInt64());
        Assert.Equal("BOX-B", boxes.GetProperty("items")[0].GetProperty("ContainerNo").GetString());
        Assert.Equal(1, boxes.GetProperty("counts")[0].GetProperty("Qty").GetInt32());
        Assert.Equal(0, (await Search(query with { Numbers = "BOX-A" })).GetProperty("total").GetInt64());
        Assert.Equal(0, (await Search(query with { ContainerNumbers = "BL-BATCH" })).GetProperty("total").GetInt64());
        Assert.Equal(1, (await Search(query with { Numbers = null })).GetProperty("total").GetInt64());
        var limit = string.Join(";", Enumerable.Range(1, 500));
        await Search(query with { Numbers = limit, ContainerNumbers = limit + ";1" });
        await Assert.ThrowsAsync<BusinessException>(() => Search(query with { ContainerNumbers = limit + ";501" }));
        await Assert.ThrowsAsync<BusinessException>(() => Search(query with { Numbers = limit + ";501" }));
    }

    [SqlFact]
    public async Task WaybillAcceptsIntReferencesAndFiltersByCustomsPort()
    {
        var services = new ServiceCollection();
        services.AddSingleton(db.Config);
        services.AddKeyedSingleton<IFreeSql>(DbKeys.Base, db.Orm);
        services.AddScoped<ICodexRepository, CodexRepository>();
        services.AddSingleton<ICurrentUser>(db.User);
        services.AddLinkWinRepositories(typeof(SeaRepository).Assembly);
        services.AddLinkWinServices(typeof(SeaOrderService).Assembly);
        await using var provider = services.BuildServiceProvider(validateScopes: true);
        await using var scope = provider.CreateAsyncScope();
        var service = scope.ServiceProvider.GetRequiredService<ISeaOrderService>();
        var input = Draft("BL-REF") with
        {
            Bill = Values(new { WaybillNo = "BL-REF", ConsigneeId = 1, CustomsPortId = 3, BrokerAuthCode = "AUTH", OriginPortName = "NANSHA, CHINA", DestPortName = "JEDDAH, SAUDI ARABIA" })
        };
        var id = await service.SaveEditor(input);
        var detail = JsonSerializer.SerializeToElement(await service.Detail(id));
        Assert.Equal("NANSHA, CHINA", detail.GetProperty("bill").GetProperty("OriginPortName").GetString());
        Assert.Equal("JEDDAH, SAUDI ARABIA", detail.GetProperty("bill").GetProperty("DestPortName").GetString());
        var query = new SeaSearch(null, "all", null, "BL-REF", null, 3, null, null, null, null);
        async Task<long> Count(SeaSearch q) =>
            JsonSerializer.SerializeToElement(await service.Search(q)).GetProperty("total").GetInt64();
        Assert.Equal(1, await Count(query));
        Assert.Equal(0, await Count(query with { CustomsPortId = 2 }));

        var invalid = Draft("BL-OVERFLOW") with
        {
            Bill = Values(new { WaybillNo = "BL-OVERFLOW", ConsigneeId = 1, CustomsPortId = 3, BrokerAuthCode = "AUTH", DestPortName = new string('A', 101) })
        };
        var error = await Assert.ThrowsAsync<BusinessException>(() => service.SaveEditor(invalid));
        Assert.Contains("目的港", error.Message);
    }

    [SqlFact]
    public async Task DraftAllowsMissingFieldsAndReviewChecksStoredRows()
    {
        await using var repo = new SeaRepository(db.Config, db.User);
        var service = new SeaOrderService(repo, db.User, db.Config, new CodexRepository(db.Orm, db.User));
        var full = Draft("BL-PARTIAL");
        var empty = full with { Bill = null, Invoice = null, Boxes = [], Goods = [] };
        var id = await service.SaveEditor(empty);
        await SetBillRequired(id, false);
        async Task<JsonElement> Detail() => JsonSerializer.SerializeToElement(await service.Detail(id));
        async Task<SeaEditor> Edit() => empty with {
            OrderId = id, RequestId = Guid.NewGuid(),
            RowVer = (await Detail()).GetProperty("header").GetProperty("RowVer").GetString()
        };
        await service.SaveEditor((await Edit()) with {
            Values = Values(new { Remark = "partial" }),
            Bill = Values(new { WaybillNo = "BL-PARTIAL", ConsigneeId = 1 }),
            Invoice = Values(new { TtlAmount = 120 }),
            Boxes = [new(-1, null, null, Values(new { Packages = 2 })), new(-2, null, null, Values(new { Packages = 3 }))],
            Goods = [new(-3, -1, null, Values(new { Quantity = 1 }))]
        });
        var saved = await Detail();
        Assert.Equal("partial", saved.GetProperty("header").GetProperty("Remark").GetString());
        Assert.Equal(2, saved.GetProperty("boxes").GetArrayLength());
        Assert.Single(saved.GetProperty("goods").EnumerateArray());
        await service.SaveEditor(await Edit());
        var review = await Edit();
        var missing = await Assert.ThrowsAsync<BusinessException>(() => service.SubmitForReview(review));
        Assert.Contains("清关口岸", missing.Message);
        // 选好口岸但没有授权码，切到发票页单独保存时不再发送提单。
        await service.SaveEditor(review with {
            RequestId = Guid.NewGuid(),
            Bill = Values(new { WaybillNo = "BL-PARTIAL", ConsigneeId = 1, CustomsPortId = 3, BrokerAuthCode = " " })
        });
        await service.SaveEditor((await Edit()) with { Invoice = full.Invoice });
        var afterInvoice = await Detail();
        Assert.Equal("INV", afterInvoice.GetProperty("invoice").GetProperty("InvoiceNo").GetString());
        Assert.Equal(3, afterInvoice.GetProperty("bill").GetProperty("CustomsPortId").GetInt32());
        review = await Edit();
        missing = await Assert.ThrowsAsync<BusinessException>(() => service.SubmitForReview(review));
        Assert.Contains("清关授权码", missing.Message);
        missing = await Assert.ThrowsAsync<BusinessException>(() => service.SubmitForReview(review with { Bill = full.Bill, Invoice = full.Invoice }));
        Assert.Contains("柜号", missing.Message);
        Assert.Equal(10, (await Detail()).GetProperty("header").GetProperty("Status1i").GetInt32());
    }

    [SqlFact]
    public async Task WaybillRequiresConsigneeButOrderCanBeCreatedWithoutWaybill()
    {
        await using var repo = new SeaRepository(db.Config, db.User);
        var service = new SeaOrderService(repo, db.User, db.Config, new CodexRepository(db.Orm, db.User));
        var draft = Draft("BL-CONSIGNEE") with { Invoice = null, Boxes = [], Goods = [] };
        var id = await service.SaveEditor(draft with { Bill = null });
        async Task<JsonElement> Detail() => JsonSerializer.SerializeToElement(await service.Detail(id));
        var version = (await Detail()).GetProperty("header").GetProperty("RowVer").GetString();
        var edit = draft with { OrderId = id, RequestId = Guid.NewGuid(), RowVer = version };
        foreach (var invalid in new int?[] { null, 0, -1, 2, 999 })
        {
            var bill = Values(new { WaybillNo = "BL-CONSIGNEE", ConsigneeId = invalid, CustomsPortId = 3, BrokerAuthCode = "AUTH" });
            var error = await Assert.ThrowsAsync<BusinessException>(() => service.SaveEditor(edit with { Bill = bill }));
            Assert.Contains("收货主体", error.Message);
            await Assert.ThrowsAsync<BusinessException>(() => service.SubmitForReview(edit with { Bill = bill }));
            await Assert.ThrowsAsync<BusinessException>(() => service.Execute(
                new SeaCommand(Guid.NewGuid(), "bill", id, version, null, null, null, bill)));
        }
        Assert.Equal(new[] { "AUTH" }, await repo.BrokerCodesAsync(1, 3));
        Assert.Empty(await repo.BrokerCodesAsync(1, 2));
        Assert.Empty(await repo.BrokerCodesAsync(2, 3));
        foreach (var code in new[] { "OFF", "DEL", "UNKNOWN" })
        {
            var bill = Values(new { WaybillNo = "BL-CONSIGNEE", ConsigneeId = 1, CustomsPortId = 3, BrokerAuthCode = code });
            var error = await Assert.ThrowsAsync<BusinessException>(() => service.SaveEditor(edit with { Bill = bill }));
            Assert.Contains("授权码", error.Message);
        }
        Assert.Equal(JsonValueKind.Null, (await Detail()).GetProperty("bill").ValueKind);
        await service.SaveEditor(edit);
        var saved = await Detail();
        Assert.Equal("AUTH", saved.GetProperty("bill").GetProperty("BrokerAuthCode").GetString());
        Assert.Equal(1, saved.GetProperty("bill").GetProperty("ConsigneeId").GetInt32());
        Assert.Equal(10, saved.GetProperty("header").GetProperty("Status1i").GetInt32());
    }

    [SqlFact]
    public async Task WaybillCarrierIsOptionalAndMustComeFromShippingView()
    {
        await using var repo = new SeaRepository(db.Config, db.User);
        using var cache = new MemoryCache(new MemoryCacheOptions());
        var language = new LanguageContext { Current = new(3, "ar", "العربية", true, false) };
        var texts = new LanguageResourceService(new OrderTexts(), language, new LanguageCache(cache));
        var service = new SeaOrderService(repo, db.User, db.Config, new CodexRepository(db.Orm, db.User), texts);
        var options = JsonSerializer.SerializeToElement(await service.Options());
        Assert.Equal(23, Assert.Single(options.GetProperty("customs").EnumerateArray()).GetProperty("Id").GetInt32());
        var carrier = Assert.Single(options.GetProperty("carriers").EnumerateArray());
        Assert.Equal(12, carrier.GetProperty("Id").GetInt32());
        var supplier = options.GetProperty("suppliers").EnumerateArray().Single(x => x.GetProperty("Id").GetInt32() == 12);
        Assert.Equal("شركة الشحن", supplier.GetProperty("DisplayName").GetString());
        Assert.False(supplier.TryGetProperty("NameLtCn", out _));
        Assert.Equal("测试船公司", carrier.GetProperty("NameCn").GetString());
        Assert.Equal("Carrier", carrier.GetProperty("NameEn").GetString());
        Assert.Equal("شركة الشحن", carrier.GetProperty("NameLc").GetString());
        Assert.Equal("شركة الشحن", carrier.GetProperty("DisplayName").GetString());
        Assert.Equal("测试代理", options.GetProperty("custAgents")[0].GetProperty("DisplayName").GetString());
        Assert.Equal("C1", options.GetProperty("customs")[0].GetProperty("DisplayName").GetString());
        Assert.Contains(options.GetProperty("suppliers").EnumerateArray(), s => s.GetProperty("Id").GetInt32() == 9);

        var draft = Draft("BL-SHIP") with { Bill = Values(new { WaybillNo = "BL-SHIP", ConsigneeId = 1, CustomsPortId = 3, BrokerAuthCode = "AUTH", CarrierId = 12, CustomsId = 23 }) };
        var id = await service.SaveEditor(draft);
        async Task<JsonElement> Detail() => JsonSerializer.SerializeToElement(await service.Detail(id));
        var detail = await Detail();
        Assert.Equal(23, detail.GetProperty("bill").GetProperty("CustomsId").GetInt32());
        Assert.Equal(12, detail.GetProperty("bill").GetProperty("CarrierId").GetInt32());
        var version = detail.GetProperty("header").GetProperty("RowVer").GetString();
        var edit = draft with { OrderId = id, RequestId = Guid.NewGuid(), RowVer = version, Invoice = null, Boxes = [], Goods = [] };
        foreach (var invalid in new[] { 9, 13, 14, 999 })
        {
            var bill = Values(new { WaybillNo = "BL-SHIP", ConsigneeId = 1, CustomsPortId = 3, BrokerAuthCode = "AUTH", CarrierId = invalid });
            await Assert.ThrowsAsync<BusinessException>(() => service.SaveEditor(edit with { Bill = bill }));
            await Assert.ThrowsAsync<BusinessException>(() => service.Execute(
                new SeaCommand(Guid.NewGuid(), "bill", id, version, null, null, null, bill)));
        }
        var wrongCustoms = Values(new { WaybillNo = "BL-SHIP", ConsigneeId = 1, CustomsPortId = 3, BrokerAuthCode = "AUTH", CustomsId = 12 });
        var invalidCustoms = await Assert.ThrowsAsync<BusinessException>(() => service.SaveEditor(edit with { Bill = wrongCustoms }));
        Assert.Contains("海关", invalidCustoms.Message);
        await service.SaveEditor(edit with { Bill = Values(new { WaybillNo = "BL-SHIP", ConsigneeId = 1, CustomsPortId = 3, BrokerAuthCode = "AUTH", CarrierId = (int?)null }) });
        Assert.Equal(JsonValueKind.Null, (await Detail()).GetProperty("bill").GetProperty("CustomsId").ValueKind);
        Assert.Equal(JsonValueKind.Null, (await Detail()).GetProperty("bill").GetProperty("CarrierId").ValueKind);
    }

    [SqlFact]
    public async Task HeaderRequiresAnAvailableCustomsAgentAndPreservesUneditedFields()
    {
        await using var repo = new SeaRepository(db.Config, db.User);
        var service = new SeaOrderService(repo, db.User, db.Config, new CodexRepository(db.Orm, db.User));
        var options = JsonSerializer.SerializeToElement(await service.Options());
        Assert.Equal(9, options.GetProperty("custAgents")[0].GetProperty("Id").GetInt32());
        var input = Draft("BL-AGENT");
        input.Values.Remove("CustAgentId");
        await Assert.ThrowsAsync<BusinessException>(() => service.SaveEditor(input));
        input.Values["CustAgentId"] = JsonSerializer.SerializeToElement(888);
        await Assert.ThrowsAsync<BusinessException>(() => service.SaveEditor(input));
        input.Values["CustAgentId"] = JsonSerializer.SerializeToElement(9);
        var id = await service.SaveEditor(input);
        await db.Sql($"UPDATE dbo.tb_Order_BaseInfo SET TransAgentDept='Dept' WHERE Id={id}");
        async Task<JsonElement> Header() => JsonSerializer.SerializeToElement(await service.Detail(id)).GetProperty("header");
        var header = await Header();
        Assert.Equal(9, header.GetProperty("CustAgentId").GetInt32());
        Assert.False(header.GetProperty("NeedDelivery").GetBoolean());
        Assert.Equal(0, header.GetProperty("Status2i").GetInt32());
        await service.SaveEditor(input with {
            OrderId = id, RequestId = Guid.NewGuid(), RowVer = header.GetProperty("RowVer").GetString(),
            Bill = null, Invoice = null, Boxes = [], Goods = []
        });
        var saved = await Header();
        Assert.False(saved.TryGetProperty("BrokerAuthCode", out _));
        Assert.Equal("Dept", saved.GetProperty("TransAgentDept").GetString());
    }

    [SqlFact]
    public async Task SubtypeControlsEditorStandaloneCommandsAndReviewWithoutDeletingHistory()
    {
        await using var repo = new SeaRepository(db.Config, db.User);
        var service = new SeaOrderService(repo, db.User, db.Config, new CodexRepository(db.Orm, db.User));
        await db.Sql("""
            INSERT dbo.tb_Base_Serv2Type(Id,ServKindId,Code,NameLtId,IsDeleted,IsActived,DetailType)
            VALUES (401,1,'BOX',1,0,1,1),(402,1,'GZC',1,0,1,2),(403,1,'BOTH',1,0,1,3);
            """);
        async Task<JsonElement> Read(int id) => JsonSerializer.SerializeToElement(await service.Detail(id));
        try
        {
            foreach (var type in new[] {401,402})
            {
                var draft = Draft("DETAIL-" + type);
                draft.Values["ServTypeId"] = JsonSerializer.SerializeToElement(type);
                var id = await service.SaveEditor(draft with { Boxes = [], Goods = [] });
                await SetBillRequired(id, false);
                var h = (await Read(id)).GetProperty("header");
                Assert.Equal(type - 400, h.GetProperty("DetailType").GetInt32());
                var review = draft with { OrderId = id, RequestId = Guid.NewGuid(), RowVer = h.GetProperty("RowVer").GetString(),
                    Bill = null, Invoice = null, Boxes = [], Goods = [] };
                var missing = await Assert.ThrowsAsync<BusinessException>(() => service.SubmitForReview(review));
                Assert.Contains(type == 401 ? "货柜明细" : "商品明细", missing.Message);
                var invalid = type == 401 ? review with { Goods = draft.Goods } : review with { Boxes = draft.Boxes };
                await Assert.ThrowsAsync<BusinessException>(() => service.SaveEditor(invalid));
                var command = new SeaCommand(Guid.NewGuid(), type == 401 ? "goods" : "box", id, review.RowVer,
                    null, null, null, type == 401 ? draft.Goods[0].Values : draft.Boxes[0].Values);
                await Assert.ThrowsAsync<BusinessException>(() => service.Execute(command));
                if (type == 402)
                    await Assert.ThrowsAsync<BusinessException>(() => service.SaveEditor(review with { Goods = draft.Goods }));
                await service.SubmitForReview(type == 401 ? review with { Boxes = draft.Boxes }
                    : review with { Goods = [draft.Goods[0] with { BoxKey = null }] });
                var saved = await Read(id);
                Assert.Equal(type == 401 ? 2 : 0, saved.GetProperty("boxes").GetArrayLength());
                Assert.Equal(type == 401 ? 0 : 1, saved.GetProperty("goods").GetArrayLength());
            }

            var both = Draft("DETAIL-HISTORY");
            both.Values["ServTypeId"] = JsonSerializer.SerializeToElement(403);
            var historicalId = await service.SaveEditor(both);
            var original = await Read(historicalId);
            var item = original.GetProperty("goods")[0].GetProperty("Id").GetInt32();
            var update = both with { RequestId = Guid.NewGuid(), OrderId = historicalId, Boxes = [], Goods = [],
                RowVer = original.GetProperty("header").GetProperty("RowVer").GetString(), Invoice = null, Bill = null };
            both.Values["ServTypeId"] = JsonSerializer.SerializeToElement(402);
            await Assert.ThrowsAsync<BusinessException>(() => service.SaveEditor(update));
            both.Values["ServTypeId"] = JsonSerializer.SerializeToElement(403);
            await db.Sql("UPDATE dbo.tb_Base_Serv2Type SET DetailType=1 WHERE Id=403");
            Assert.Empty((await Read(historicalId)).GetProperty("goods").EnumerateArray());
            await Assert.ThrowsAsync<BusinessException>(() => service.SaveEditor(update with { RemovedGoods = [item] }));
            await db.Sql($"UPDATE dbo.tb_OdrHy_GoodsInfo SET InvoiceId=NULL WHERE Id={item}");
            await service.SaveEditor(update with { Invoice = both.Invoice });
            await db.Sql($"""
                IF NOT EXISTS(SELECT 1 FROM dbo.tb_OdrHy_GoodsInfo WHERE Id={item} AND InvoiceId IS NULL AND IsDeleted=0)
                    THROW 51000, 'Hidden goods should remain untouched', 1;
                UPDATE dbo.tb_Base_Serv2Type SET DetailType=3 WHERE Id=403;
                """);
            Assert.Equal(item, (await Read(historicalId)).GetProperty("goods")[0].GetProperty("Id").GetInt32());
        }
        finally
        {
            await db.Sql("UPDATE dbo.tb_Base_Serv2Type SET IsDeleted=1 WHERE Id IN (401,402,403)");
        }
    }

    [SqlFact]
    public async Task SubtypeIsRequiredOnCreateAndEdit()
    {
        await using var repo = new SeaRepository(db.Config, db.User);
        var service = new SeaOrderService(repo, db.User, db.Config, new CodexRepository(db.Orm, db.User));
        var input = Draft("BL-NO-TYPE");
        input.Values.Remove("ServTypeId");
        await Assert.ThrowsAsync<BusinessException>(() => service.SaveEditor(input));
        input.Values["ServTypeId"] = JsonSerializer.SerializeToElement(0);
        await Assert.ThrowsAsync<BusinessException>(() => service.SaveEditor(input));
        input.Values["ServTypeId"] = JsonSerializer.SerializeToElement(1);
        var id = await service.SaveEditor(input);
        async Task<JsonElement> Header() => JsonSerializer.SerializeToElement(await service.Detail(id)).GetProperty("header");
        var header = await Header();
        var number = header.GetProperty("OrderNo").GetString();
        Assert.StartsWith("HY-TEST-", number);
        Assert.Equal(1, header.GetProperty("ServTypeId").GetInt32());
        async Task Update(int type)
        {
            var values = Draft("BL-NO-TYPE").Values;
            values["ServTypeId"] = JsonSerializer.SerializeToElement(type);
            await service.SaveEditor(input with {
                OrderId = id, RequestId = Guid.NewGuid(), RowVer = header.GetProperty("RowVer").GetString(),
                Values = values, Bill = null, Invoice = null, Boxes = [], Goods = []
            });
            header = await Header();
            Assert.Equal(number, header.GetProperty("OrderNo").GetString());
            Assert.Equal(type, header.GetProperty("ServTypeId").GetInt32());
        }
        await Update(1);
        await Assert.ThrowsAsync<BusinessException>(() => Update(0));
        await Assert.ThrowsAsync<BusinessException>(() => Update(999));
        await SetBillRequired(id, false);
        await service.Execute(new SeaCommand(Guid.NewGuid(), "confirm", id,
            header.GetProperty("RowVer").GetString(), null, null, null, new()));
    }

    [SqlFact]
    public async Task DisabledRuleBlocksCreationAndConcurrentRetriesIssueOnlyOneNumber()
    {
        var input = Draft("BL-CODEX");
        async Task<int> Save()
        {
            await using var repo = new SeaRepository(db.Config, db.User);
            var service = new SeaOrderService(repo, db.User, db.Config, new CodexRepository(db.Orm, db.User));
            return await service.SaveEditor(input);
        }

        await db.Sql("update dbo.tb_Basc_Codex set IsActived=0 where Code='OrderNoHY'");
        try
        {
            var error = await Assert.ThrowsAsync<BusinessException>(Save);
            Assert.Contains("OrderNoHY", error.Message);
        }
        finally
        {
            await db.Sql("update dbo.tb_Basc_Codex set IsActived=1 where Code='OrderNoHY'");
        }

        int Issued() => Convert.ToInt32(db.Orm.Ado.ExecuteScalar("select count(*) from dbo.TestOrderNumbers"));
        var before = Issued();
        var ids = await Task.WhenAll(Save(), Save());
        Assert.Equal(ids[0], ids[1]);
        Assert.Equal(before + 1, Issued());
    }

    [SqlFact]
    public async Task ReviewChecksAttachmentsThenBillInvoiceContainersAndGoodsButSavingAllowsEmptyTabs()
    {
        await using var repo = new SeaRepository(db.Config, db.User);
        var service = new SeaOrderService(repo, db.User, db.Config, new CodexRepository(db.Orm, db.User));
        var draft = Draft("BL-REQUIRED");
        var empty = draft with { Bill = null, Invoice = null, Boxes = [], Goods = [] };
        var id = await service.SaveEditor(empty);
        async Task<JsonElement> Detail() => JsonSerializer.SerializeToElement(await service.Detail(id));
        var version = (await Detail()).GetProperty("header").GetProperty("RowVer").GetString();
        var review = empty with { OrderId = id, RowVer = version, RequestId = Guid.NewGuid() };
        var confirm = new SeaCommand(Guid.NewGuid(), "confirm", id, version, null, null, null, new());
        async Task Blocked(SeaEditor input, string expected)
        {
            var error = await Assert.ThrowsAsync<BusinessException>(() => service.SubmitForReview(input));
            Assert.Contains(expected, error.Message);
        }
        await Blocked(review, "必传附件：Bill");
        await Blocked(review with { Bill = Values(new { WaybillNo = " " }) }, "必传附件：Bill");
        await SetBillRequired(id, false);
        var missingBill = await Assert.ThrowsAsync<BusinessException>(() => service.Execute(confirm));
        Assert.Contains("提单号", missingBill.Message);
        await Blocked(review, "提单号");
        await Blocked(review with { Bill = Values(new { WaybillNo = "  " }) }, "提单号");
        await Blocked(review with { Bill = Values(new { WaybillNo = "BL-REQUIRED" }) }, "收货主体");
        await Blocked(review with { Bill = Values(new { WaybillNo = "BL-REQUIRED", ConsigneeId = 1, CustomsPortId = 3, BrokerAuthCode = "AUTH", ShipperName = "  " }) }, "发货人");
        var withBill = review with { Bill = draft.Bill };
        await Blocked(withBill, "发票号");
        await Blocked(withBill with { Invoice = Values(new { InvoiceNo = "INV" }) }, "币种");
        await Blocked(withBill with { Invoice = Values(new { InvoiceNo = "INV", Currency = "SAR" }) }, "出口商");
        await Blocked(withBill with { Invoice = Values(new { InvoiceNo = "INV", Currency = "SAR", ExporterName = "Acme Co., Ltd." }) }, "发票金额");
        var withInvoice = withBill with { Invoice = draft.Invoice };
        await Blocked(withInvoice, "货柜明细");
        var withBoxes = withInvoice with { Boxes = draft.Boxes };
        await Blocked(withBoxes, "商品明细");
        var unchanged = await Detail();
        Assert.Equal(JsonValueKind.Null, unchanged.GetProperty("bill").ValueKind);
        Assert.Equal(JsonValueKind.Null, unchanged.GetProperty("invoice").ValueKind);
        Assert.Empty(unchanged.GetProperty("boxes").EnumerateArray());
        Assert.Equal(10, unchanged.GetProperty("header").GetProperty("Status1i").GetInt32());
        var complete = withBoxes with { Goods = draft.Goods };
        Assert.Equal(id, await service.SubmitForReview(complete));
    }

    [SqlFact]
    public async Task ReviewComparesTheEffectiveShipperAndExporterIncludingUnchangedTabs()
    {
        await using var repo = new SeaRepository(db.Config, db.User);
        var service = new SeaOrderService(repo, db.User, db.Config, new CodexRepository(db.Orm, db.User));
        var draft = Draft("BL-EXPORTER");
        var id = await service.SaveEditor(draft);
        await SetBillRequired(id, false);
        async Task<JsonElement> Detail() => JsonSerializer.SerializeToElement(await service.Detail(id));
        async Task<SeaEditor> Edit() => draft with {
            OrderId = id, RequestId = Guid.NewGuid(), RowVer = (await Detail()).GetProperty("header").GetProperty("RowVer").GetString(),
            Bill = null, Invoice = null, Boxes = [], Goods = []
        };
        var edit = await Edit();
        var changedBill = Values(new { WaybillNo = "BL-EXPORTER", ConsigneeId = 1, CustomsPortId = 3, BrokerAuthCode = "AUTH", ShipperName = "ACME Co. Ltd." });
        var changedInvoice = Values(new { InvoiceNo = "INV", Currency = "SAR", ExporterName = "ACME Co., LLC" });
        foreach (var change in new[] { edit with { Bill = changedBill }, edit with { Invoice = changedInvoice } })
        {
            var mismatch = await Assert.ThrowsAsync<BusinessException>(() => service.SubmitForReview(change));
            Assert.Contains("发票出口商与提单发货人不一致", mismatch.Message);
        }
        await service.SaveEditor(edit with { Invoice = changedInvoice });
        var saved = await Detail();
        Assert.Equal("ACME Co., LLC", saved.GetProperty("invoice").GetProperty("ExporterName").GetString());
        Assert.Equal("ACME Co., Ltd.", saved.GetProperty("bill").GetProperty("ShipperName").GetString());
        var retry = await Edit();
        var confirm = new SeaCommand(Guid.NewGuid(), "confirm", id, retry.RowVer, null, null, null, new());
        var blocked = await Assert.ThrowsAsync<BusinessException>(() => service.Execute(confirm));
        Assert.Contains("发票出口商与提单发货人不一致", blocked.Message);
        var corrected = Values(new { InvoiceNo = "INV", Currency = "SAR", ExporterName = "  acme   CO.,\tLTD. ", TtlAmount = 120 });
        Assert.Equal(id, await service.SubmitForReview(retry with { Invoice = corrected }));
    }

    [SqlFact]
    public async Task SubmittingForReviewSavesChangesAndTransitionsOnlyOnce()
    {
        await using var repo = new SeaRepository(db.Config, db.User);
        var service = new SeaOrderService(repo, db.User, db.Config, new CodexRepository(db.Orm, db.User));
        var draft = Draft("BL-REVIEW");
        var id = await service.SaveEditor(draft);
        async Task<JsonElement> Detail() => JsonSerializer.SerializeToElement(await service.Detail(id));
        var before = await Detail();
        var header = before.GetProperty("header");
        Assert.Equal(10, header.GetProperty("Status1i").GetInt32());
        var review = draft with
        {
            RequestId = Guid.NewGuid(), OrderId = id, RowVer = header.GetProperty("RowVer").GetString(),
            Bill = Values(new { WaybillNo = "BL-REVIEW-UPDATED", ConsigneeId = 1, CustomsPortId = 3, BrokerAuthCode = "AUTH", ShipperName = "Acme Co., Ltd." }), Invoice = null, Boxes = [], Goods = []
        };
        await Assert.ThrowsAsync<BusinessException>(() => service.SubmitForReview(review with { RowVer = "stale" }));
        await SetBillRequired(id, false);
        await Assert.ThrowsAsync<BusinessException>(() => service.SubmitForReview(review with { RemovedGoods = [-1] }));
        var lastGoods = before.GetProperty("goods")[0].GetProperty("Id").GetInt32();
        var removed = await Assert.ThrowsAsync<BusinessException>(() =>
            service.SubmitForReview(review with { RemovedGoods = [lastGoods] }));
        Assert.Contains("商品明细", removed.Message);
        var unchanged = await Detail();
        Assert.Equal(10, unchanged.GetProperty("header").GetProperty("Status1i").GetInt32());
        Assert.Equal("BL-REVIEW", unchanged.GetProperty("bill").GetProperty("WaybillNo").GetString());
        Assert.Equal(id, await service.SubmitForReview(review));
        Assert.Equal(id, await service.SubmitForReview(review));
        var after = await Detail();
        Assert.Equal(20, after.GetProperty("header").GetProperty("Status1i").GetInt32());
        Assert.Equal("BL-REVIEW-UPDATED", after.GetProperty("bill").GetProperty("WaybillNo").GetString());
        Assert.Single(after.GetProperty("events").EnumerateArray(), e => e.GetProperty("EventCode").GetString() == "confirm");
        await Assert.ThrowsAsync<BusinessException>(() => service.SubmitForReview(review with {
            RequestId = Guid.NewGuid(), RowVer = after.GetProperty("header").GetProperty("RowVer").GetString()
        }));
    }

    [SqlFact]
    public async Task EditorIsIdempotentAndRollsBackInvalidContainerRemoval()
    {
        await using var repo = new SeaRepository(db.Config, db.User);
        var service = new SeaOrderService(repo, db.User, db.Config, new CodexRepository(db.Orm, db.User));
        var input = Draft("BL-EDIT");
        var id = await service.SaveEditor(input);
        var issued = db.Orm.Ado.ExecuteScalar("select count(*) from dbo.TestOrderNumbers");
        Assert.Equal(id, await service.SaveEditor(input));
        Assert.Equal(issued, db.Orm.Ado.ExecuteScalar("select count(*) from dbo.TestOrderNumbers"));
        var detail = JsonSerializer.SerializeToElement(await service.Detail(id));
        var box = detail.GetProperty("boxes")[0];
        var version = detail.GetProperty("header").GetProperty("RowVer").GetString();
        Assert.Equal("C1", box.GetProperty("ContainerNo").GetString());
        Assert.Equal(box.GetProperty("Id").GetInt32(), detail.GetProperty("goods")[0].GetProperty("ContainerId").GetInt32());
        var invalid = input with
        {
            RequestId = Guid.NewGuid(), OrderId = id, RowVer = version,
            Bill = Values(new { WaybillNo = "must-rollback", ConsigneeId = 1, CustomsPortId = 3, BrokerAuthCode = "AUTH" }), Invoice = null, Boxes = [], Goods = [],
            RemovedBoxes = [new(box.GetProperty("Id").GetInt32(), box.GetProperty("RowVer").GetString()!)]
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
        var service = new SeaOrderService(repo, db.User, db.Config, new CodexRepository(db.Orm, db.User));
        var id = await service.SaveEditor(Draft("BL-HISTORY"));
        async Task<JsonElement> Search(int status, string scope, int code) =>
            JsonSerializer.SerializeToElement(await service.Search(
                new SeaSearch(status, scope, code, "BL-HISTORY", null, null, null, null, null, null)));
        async Task<long> Count(int status, string scope, int code) =>
            (await Search(status, scope, code)).GetProperty("total").GetInt64();

        Assert.Equal(1, await Count(10, "order", 0));
        Assert.Equal(0, await Count(20, "order", 0));
        await db.Sql($"UPDATE dbo.tb_Order_BaseInfo SET Status1i=20 WHERE Id={id}");
        Assert.Equal(1, await Count(20, "order", 10));
        await db.Sql($"UPDATE dbo.tb_Order_BaseInfo SET Status1i=40 WHERE Id={id}");
        Assert.Equal(0, await Count(10, "order", 0));
        Assert.Equal(1, await Count(99, "order", 99));
        await db.Sql($"UPDATE dbo.tb_Order_BaseInfo SET Status1i=99 WHERE Id={id}");
        Assert.Equal(1, await Count(99, "order", 99));
        await db.Sql($"""
            UPDATE dbo.tb_Order_BaseInfo SET Status1i=30,Status2i=50 WHERE Id={id};
            UPDATE dbo.tb_OdrHy_Container SET Status2i=CASE WHEN ContainerNo='C1' THEN 25 ELSE 50 END WHERE OrderId={id};
            """);
        var result = await Search(30, "container", 30);
        Assert.Equal(1, result.GetProperty("total").GetInt64());
        Assert.Equal(50, result.GetProperty("items")[0].GetProperty("ContainerStatus").GetInt32());
        Assert.Equal(1, await Count(30, "container", 20));
        await db.Sql($"""
            UPDATE dbo.tb_Order_BaseInfo SET Status1i=90,Status2i=90 WHERE Id={id};
            UPDATE dbo.tb_OdrHy_Container SET Status2i=100,ClosedAt=SYSUTCDATETIME(),SignedTime=SYSUTCDATETIME(),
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
    public async Task AttachmentReviewOnlyChangesSelectedUploadedDocument()
    {
        await using var repo = new SeaRepository(db.Config, db.User);
        var service = new SeaOrderService(repo, db.User, db.Config, new CodexRepository(db.Orm, db.User));
        var draft = Draft("BL-FILE-AUDIT");
        draft.Values["ServNameId"] = JsonSerializer.SerializeToElement(2);
        var id = await service.SaveEditor(draft);
        async Task<JsonElement> Detail() => JsonSerializer.SerializeToElement(await service.Detail(id));
        var detail = await Detail();
        var files = detail.GetProperty("files");
        int Key(int i) => files[i].GetProperty("Id").GetInt32();
        SeaCommand Command(string action, int i, int result, string memo = "") =>
            new(Guid.NewGuid(), action, id, detail.GetProperty("header").GetProperty("RowVer").GetString(),
                null, null, action == "confirm" ? null : Key(i),
                Values(new { FormFileId = 100 + i, AuditResult = result, AuditMemo = memo }));
        await Assert.ThrowsAsync<BusinessException>(() => service.Execute(Command("auditFile", 0, 1)));
        await SetBillRequired(id, false);
        await service.Execute(Command("confirm", 0, 1));
        detail = await Detail();
        await Assert.ThrowsAsync<BusinessException>(() => service.Execute(Command("auditFile", 0, 1)));
        await repo.RunTransactionAsync(async () =>
        {
            for (var i = 0; i < 2; i++)
                await repo.Update("tb_Order_ServiceAttn", id, Key(i), new Row { ["IsUpload"] = true, ["FormFileId"] = 100L + i });
            return true;
        });
        await Assert.ThrowsAsync<BusinessException>(() => service.Execute(Command("auditFile", 0, 2)));
        await Assert.ThrowsAsync<BusinessException>(() => service.Execute(Command("auditFile", 0, 3)));
        var pass = Command("auditFile", 0, 1);
        await service.Execute(pass);
        await service.Execute(pass);
        detail = await Detail();
        Assert.Equal(20, detail.GetProperty("header").GetProperty("Status1i").GetInt32());
        var first = detail.GetProperty("files")[0];
        Assert.True(first.GetProperty("IsAudit").GetBoolean());
        Assert.Equal(1, first.GetProperty("AuditResult").GetInt32());
        Assert.Equal(100, first.GetProperty("FormFileId").GetInt32());
        Assert.False(detail.GetProperty("files")[1].GetProperty("IsAudit").GetBoolean());
        await Assert.ThrowsAsync<BusinessException>(() => service.Execute(Command("auditFile", 0, 2, " ")));
        var stale = Command("auditFile", 0, 2, "wrong version");
        var recheck = Command("auditFile", 0, 2, "unreadable");
        await service.Execute(recheck);
        await service.Execute(recheck);
        await Assert.ThrowsAsync<BusinessException>(() => service.Execute(stale));
        detail = await Detail();
        var returned = detail.GetProperty("files")[0];
        Assert.Equal(2, returned.GetProperty("AuditResult").GetInt32());
        Assert.Equal("unreadable", returned.GetProperty("AuditMemo").GetString());
        Assert.Equal(100, returned.GetProperty("FormFileId").GetInt32());
        Assert.False(detail.GetProperty("files")[1].GetProperty("IsAudit").GetBoolean());
        Assert.Equal(2, detail.GetProperty("events").EnumerateArray().Count(e => e.GetProperty("EventCode").GetString() == "auditFile"));

        await service.Execute(Command("auditFile", 0, 1));
        detail = await Detail();
        var approved = detail.GetProperty("files")[0];
        Assert.Equal(1, approved.GetProperty("AuditResult").GetInt32());
        Assert.Equal(JsonValueKind.Null, approved.GetProperty("AuditMemo").ValueKind);
        Assert.Equal(20, detail.GetProperty("header").GetProperty("Status1i").GetInt32());
        await service.Execute(Command("auditFile", 1, 2, "incorrect file"));
        var second = (await Detail()).GetProperty("files")[1];
        Assert.Equal(2, second.GetProperty("AuditResult").GetInt32());
        Assert.Equal("incorrect file", second.GetProperty("AuditMemo").GetString());
        Assert.NotEqual(JsonValueKind.Null, second.GetProperty("AuditTime").ValueKind);
        Assert.NotEqual(JsonValueKind.Null, second.GetProperty("AuditerId").ValueKind);
    }

    [SqlFact]
    public async Task ApprovalRequiresValidStateAndCurrentVersion()
    {
        await using var repo = new SeaRepository(db.Config, db.User);
        var service = new SeaOrderService(repo, db.User, db.Config, new CodexRepository(db.Orm, db.User));
        Assert.True(JsonSerializer.SerializeToElement(await service.Options()).GetProperty("canApprove").GetBoolean());
        var id = await service.SaveEditor(Draft("BL-STATE"));
        async Task<JsonElement> Header() => JsonSerializer.SerializeToElement(await service.Detail(id)).GetProperty("header");
        SeaCommand Command(string action, JsonElement header) =>
            new(Guid.NewGuid(), action, id, header.GetProperty("RowVer").GetString(), null, null, null, new());

        var pending = await Header();
        Assert.Equal(10, pending.GetProperty("Status1i").GetInt32());
        await Assert.ThrowsAsync<BusinessException>(() => service.Execute(Command("approve", pending)));
        await Assert.ThrowsAsync<BusinessException>(() => service.Execute(Command("submit", pending)));
        await SetBillRequired(id, false);
        await service.Execute(Command("confirm", pending));
        await SetBillRequired(id, true);
        Assert.Equal(20, (await Header()).GetProperty("Status1i").GetInt32());
        await Assert.ThrowsAsync<BusinessException>(() => service.Execute(Command("approve", pending)));
        await service.Execute(Command("approve", await Header()));
        Assert.Equal(30, (await Header()).GetProperty("Status1i").GetInt32());
        await service.Execute(Command("sendDocs", await Header()));
        var pass = Command("passDocs", await Header()) with { Values = Values(new { ClearanceMode = 1, CustAgentId = 9 }) };
        var missing = await Assert.ThrowsAsync<BusinessException>(() => service.Execute(pass));
        Assert.Contains("Bill", missing.Message);
        Assert.Equal(10, (await Header()).GetProperty("Status2i").GetInt32());
        await db.Sql($"UPDATE dbo.tb_Order_ServiceAttn SET NeAudit=0 WHERE OrderId={id}");
        Assert.Empty(await repo.MissingRequiredDocumentsAsync(id));
        await db.Sql($"UPDATE dbo.tb_Order_ServiceAttn SET NeAudit=1,IsNeedful=0 WHERE OrderId={id}");
        await service.Execute(pass);
        Assert.Equal(20, (await Header()).GetProperty("Status2i").GetInt32());
        var results = JsonSerializer.SerializeToElement(await service.Search(
            new SeaSearch(30, "all", null, "BL-STATE", null, null, null, null, null, null)));
        Assert.Equal(1, results.GetProperty("total").GetInt64());
        Assert.Equal(id, results.GetProperty("items")[0].GetProperty("OrderId").GetInt32());
        Assert.Equal("CUSTOMER", results.GetProperty("items")[0].GetProperty("CustomerCode").GetString());
    }
}
