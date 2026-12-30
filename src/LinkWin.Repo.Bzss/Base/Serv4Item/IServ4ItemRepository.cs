using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial interface IServ4ItemRepository : IRepository, ICatalogRepository<Serv4Item>
{
    Task<bool> HasCompositionAsync(int id, System.Data.Common.DbTransaction tx);
    Task<bool> HasTemplateAsync(int id, System.Data.Common.DbTransaction tx);
    Task<bool> HasStatusAsync(int id, System.Data.Common.DbTransaction tx);
    Task<Serv4Item?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<Serv4Item> items)> PageAsync(int page, int size, string? keyword, int? servKindId, CancellationToken ct = default);

}
