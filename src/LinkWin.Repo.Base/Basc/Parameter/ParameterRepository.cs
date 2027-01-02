using FreeSql;
using LinkWin.Ent.Base.Auth;
using LinkWin.Core.Dtos;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Basc;

public partial class ParameterRepository : RepositoryBase<Parameter, int>, IParameterRepository
{
    public ParameterRepository(
        [FromKeyedServices(DbKeys.Base)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<Parameter?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public Task<int> InsertAsync(Parameter entity) => InsertEntityAsync(entity);
    public async Task ValidateAsync(Parameter row)
    {
        if (row.AppsId < 0 || row.AppsId != 0 && !await Fsql.Select<AppsInfo>()
            .AnyAsync(a => a.Id == row.AppsId && !a.IsDeleted))
            throw new BusinessException(MessageKeys.InvalidApp);
        if (await Repo.Select.AnyAsync(x => !x.IsDeleted && x.Id != row.Id &&
            x.AppsId == row.AppsId && x.ParamCode == row.ParamCode))
            throw new BusinessException("该应用下已存在相同的参数编码");
    }

    public async Task<Parameter?> ResolveAsync(string appCode, string paramCode, CancellationToken ct)
    {
        var appId = await Fsql.Select<AppsInfo>().Where(a => a.AppsCode == appCode && !a.IsDeleted)
            .FirstAsync(a => a.Id, ct);
        if (appId <= 0) throw new BusinessException(MessageKeys.InvalidApp, ApiCodes.Forbidden);
        return await Repo.Select.Where(x => !x.IsDeleted && x.ParamCode == paramCode &&
            (x.AppsId == appId || x.AppsId == 0)).OrderByDescending(x => x.AppsId).FirstAsync(ct);
    }

    public async Task SaveAsync(Parameter entity, Parameter before)
    {
        entity.CreatorId = before.CreatorId;
        entity.CreatorNic = before.CreatorNic;
        entity.CreateTime = before.CreateTime;
        if (entity.IsDeleted)
        {
            entity.DeleterId = Current.UserId;
            entity.DeleterNic = Current.UserNic;
            entity.DeleteTime = DateTime.UtcNow;
        }
        else
        {
            entity.UpdaterId = Current.UserId;
            entity.UpdaterNic = Current.UserNic;
            entity.UpdateTime = DateTime.UtcNow;
        }
        // 同时检查内置状态，防止并发请求在校验后把参数改为内置。
        var update = Fsql.Update<Parameter>().SetSource(entity)
            .Where(x => !x.IsDeleted && x.IsSysParam == before.IsSysParam);
        if (entity.IsDeleted)
            update = update.Where(x => !x.IsSysParam).UpdateColumns(x => new { x.IsDeleted, x.DeleterId, x.DeleterNic, x.DeleteTime });
        if (await update.ExecuteAffrowsAsync() != 1) throw new BusinessException("参数已变更，请刷新后重试");
        AuditChanges.Record(before, entity);
    }

    public async Task<(long total, List<Parameter> items)> PageAsync(int page, int size, string? keyword, int? appsId, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (appsId is int id) select = select.Where(x => x.AppsId == id);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x => x.ParamCode.Contains(kw) || x.ParamName.Contains(kw) ||
                (x.ParamValue != null && x.ParamValue.Contains(kw)) || (x.ParamType != null && x.ParamType.Contains(kw)) ||
                (x.Remark != null && x.Remark.Contains(kw)));
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }

}
