namespace LinkWin.Repo.Base.Auth;

public interface IPermissionRepository : LinkWin.Repository.IRepository
{
    Task<List<FunctionRow>> ReadFunctionsAsync(int app, int uid, CancellationToken ct);
    Task<PermissionCatalog> ReadCatalogAsync(CancellationToken ct);
    Task<PermissionReport> ReadReportAsync(int uid, int app, CancellationToken ct);
    Task<int[]?> ReadCompanyIdsAsync(int app, int uid, CancellationToken ct);
    Task<List<string>> ReadLabelsAsync(int[] ids, bool companies, CancellationToken ct);
}
