using System.Data.Common;
using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Ent.Base.Auth;
using LinkWin.Ent.Base.Basc;
using LinkWin.Service.Localization;
using LinkWin.Serv.Base.Auth;

namespace LinkWin.Service.Tests;

public class DataNameChangeTests
{
    private readonly DataNameChange change = new("名称", new() { [2] = "Name", [3] = "الاسم" });

    [Fact]
    public async Task CreationReservesThenFinalizesOneTextAndEditingReusesIt()
    {
        var session = new Session();
        var row = new OptionKind();
        await change.SaveRowAsync(session, 4, row, "费用单位", 8, () =>
        {
            Assert.Equal(17, row.NameLtId);
            Assert.StartsWith("Pending.", Assert.Single(session.Created).TextCode);
            Assert.Empty(session.Updated);
            row.Id = 6;
            return Task.CompletedTask;
        }, appendId: true);
        var (id, input) = Assert.Single(session.Updated);
        Assert.Equal(17, id);
        Assert.Equal(new TextChange(4, "Name.6", "费用单位 6", "名称", change.Translations, 8), input);

        await change.SaveRowAsync(session, 4, row, "Updated", 10, () => throw new InvalidOperationException());
        Assert.Single(session.Created);
        Assert.Equal((17, input with { TextName = "Updated", SortIndex = 10 }), session.Updated[1]);
    }

    [Fact]
    public async Task CrudInfoDefaultsToUnlinkedAndEditingPreservesBothLinks()
    {
        var session = new Session();
        var row = new CrudInfo();
        await CrudInfoService.ApplyChangesAsync(new CrudInfoCreateDto { AppsId = 1, CrudCode = "Read", CrudType = 3 },
            row, _ => throw new InvalidOperationException());
        Assert.Equal(0, row.DataInfoId);
        await change.SaveRowAsync(session, 4, row, row.CrudCode, 0, () =>
        {
            row.Id = 8;
            return Task.CompletedTask;
        });

        row.DataInfoId = 22;
        await CrudInfoService.ApplyChangesAsync(new CrudInfoUpdateDto { AppsId = 1, CrudCode = "View", CrudType = 3 },
            row, id => Task.FromResult(id == 22));
        await change.SaveRowAsync(session, 4, row, row.CrudCode, 0, () => throw new InvalidOperationException());
        Assert.Equal("View", row.CrudCode);
        Assert.Equal(22, row.DataInfoId);
        Assert.Equal(17, row.NameLtId);
        Assert.Single(session.Created);
    }

    [Theory]
    [InlineData(null, 0)]
    [InlineData(0, 0)]
    [InlineData(31, 31)]
    public async Task CrudInfoExplicitDataLinkCanBeClearedOrReplaced(int? supplied, int expected)
    {
        var row = new CrudInfo { DataInfoId = 22, NameLtId = 17 };
        var dto = new CrudInfoUpdateDto { CrudCode = "View", CrudType = 3, DataInfoId = supplied };
        await CrudInfoService.ApplyChangesAsync(dto, row, id => Task.FromResult(id == 31));
        Assert.Equal(expected, row.DataInfoId);
        Assert.Equal(17, row.NameLtId);
    }

    [Fact]
    public async Task CrudInfoInvalidDataLinkLeavesExistingLinkUnchanged()
    {
        var row = new CrudInfo { DataInfoId = 22 };
        var dto = new CrudInfoUpdateDto { CrudCode = "View", CrudType = 3, DataInfoId = 31 };
        await Assert.ThrowsAsync<BusinessException>(() =>
            CrudInfoService.ApplyChangesAsync(dto, row, _ => Task.FromResult(false)));
        Assert.Equal(22, row.DataInfoId);
    }

    [Fact]
    public async Task InsertFailureEscapesForRollbackWithoutFinalizing()
    {
        var session = new Session();
        await Assert.ThrowsAsync<InvalidOperationException>(() => change.SaveRowAsync(session, 1,
            new OptionKind(), "Test", 0, () => throw new InvalidOperationException("failed")));
        Assert.Empty(session.Updated);
    }

    [Fact]
    public async Task MissingIdentityOrLinkCannotProduceAnOrphan()
    {
        var session = new Session();
        await Assert.ThrowsAsync<BusinessException>(() => change.SaveRowAsync(session, 1,
            new OptionKind { Id = 3 }, "Test", 0, () => Task.CompletedTask));
        Assert.Empty(session.Created);
        await Assert.ThrowsAsync<BusinessException>(() => change.SaveRowAsync(session, 1,
            new OptionKind(), "Test", 0, () => Task.CompletedTask));
        Assert.Empty(session.Updated);
    }

    private sealed class Session : ILanguageWriteSession
    {
        public DbTransaction Transaction => throw new NotSupportedException();
        public List<TextChange> Created { get; } = [];
        public List<(int, TextChange)> Updated { get; } = [];
        public Task<int> CreateAsync(TextChange input)
        {
            Created.Add(input);
            return Task.FromResult(17);
        }
        public Task UpdateAsync(int id, TextChange input)
        {
            Updated.Add((id, input));
            return Task.CompletedTask;
        }
        public Task DeleteAsync(int id) => throw new NotSupportedException();
    }
}
