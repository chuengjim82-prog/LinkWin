using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Basc;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repo.Base.Basc;
using LinkWin.Serv.Base.Basc;

namespace LinkWin.Service.Tests;

public class ParameterServiceTests
{
    private sealed class Store : IParameterRepository
    {
        public Parameter Row = new() { Id = 1, ParamCode = "Size", ParamName = "大小", IsSysParam = true };
        public Task<Parameter?> GetAsync(int id, CancellationToken ct = default) => Task.FromResult<Parameter?>(Row);
        public Task ValidateAsync(Parameter row) => Task.CompletedTask;
        public Task SaveAsync(Parameter entity, Parameter before)
        {
            Row = entity;
            return Task.CompletedTask;
        }
        public Task<Parameter?> ResolveAsync(string appCode, string paramCode, CancellationToken ct) => throw new NotSupportedException();
        public Task<int> InsertAsync(Parameter entity) => throw new NotSupportedException();
        public Task<(long total, List<Parameter> items)> PageAsync(int page, int size, string? keyword, int? appsId, CancellationToken ct = default) => throw new NotSupportedException();
    }

    [Fact]
    public async Task BuiltInValueCanChangeButIdentityAndProtectionCannot()
    {
        var store = new Store();
        var service = new ParameterService(store);
        var data = new ParameterUpdateDto { ParamName = "大小", ParamCode = "Size", IsSysParam = true, ParamValue = "30" };
        await service.UpdateAsync(1, data);
        Assert.Equal("30", store.Row.ParamValue);
        data.IsSysParam = false;
        await Assert.ThrowsAsync<BusinessException>(() => service.UpdateAsync(1, data));
        data.IsSysParam = true;
        data.AppsId = 2;
        await Assert.ThrowsAsync<BusinessException>(() => service.UpdateAsync(1, data));
        data.AppsId = 0;
        data.ParamCode = "Other";
        await Assert.ThrowsAsync<BusinessException>(() => service.UpdateAsync(1, data));
        await Assert.ThrowsAsync<BusinessException>(() => service.DeleteAsync(1));
        Assert.False(store.Row.IsDeleted);
    }

    [Fact]
    public async Task OrdinaryParameterCanBeDeleted()
    {
        var store = new Store();
        store.Row.IsSysParam = false;
        await new ParameterService(store).DeleteAsync(1);
        Assert.True(store.Row.IsDeleted);
    }
}
