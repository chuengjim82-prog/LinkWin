using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Basc;
using LinkWin.Repo.Base.Abstractions;

namespace LinkWin.Repo.Bzss.Basc;

public partial class ParameterRepository : RepositoryBase<Parameter>, IParameterRepository
{
    public ParameterRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<Parameter?> GetAsync(long id) => GetByIdAsync(id);
    public Task<long> InsertAsync(Parameter entity) => InsertEntityAsync(entity);
    public Task<int> UpdateAsync(Parameter entity) => UpdateEntityAsync(entity);
    public Task<int> SoftDeleteAsync(long id) => SoftDeleteByIdAsync(id);

    public async Task<(long total, List<Parameter> items)> PageAsync(int page, int size, string? keyword)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x => (x.ParamName != null && x.ParamName.Contains(kw)) || (x.ParamValue != null && x.ParamValue.Contains(kw)) || (x.ParamType != null && x.ParamType.Contains(kw)) || (x.Remark != null && x.Remark.Contains(kw)) || (x.CreatorNic != null && x.CreatorNic.Contains(kw)) || (x.UpdaterNic != null && x.UpdaterNic.Contains(kw)) || (x.DeleterNic != null && x.DeleterNic.Contains(kw)));
        }
        var total = await select.CountAsync();
        var items = await select.Page(page, size).OrderByDescending(x => x.CreateTime).ToListAsync();
        return (total, items);
    }

}
