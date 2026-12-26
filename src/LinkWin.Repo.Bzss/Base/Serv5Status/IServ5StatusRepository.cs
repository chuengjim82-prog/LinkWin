using System.Data.Common;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Bzss.Base;

public interface IServ5StatusRepository : IDataNameRepository<Serv5Status>
{
    Task<Serv5Status?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<Serv5Status> items)> PageAsync(int page, int size, string? keyword, byte? statusLevel, int? servKindId, int? servItemId, CancellationToken ct = default);
    Task ValidateAsync(Serv5Status row, DbTransaction tx);
    Task EnsureEmptyAsync(Serv5Status row, DbTransaction tx);
}
