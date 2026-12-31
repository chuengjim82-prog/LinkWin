using System.Data.Common;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Bzss.Base;

public interface IServ6StatusRepository : IDataNameRepository<Serv6Status>
{
    Task<Serv6Status?> GetAsync(int id, CancellationToken ct = default);
    Task<(long total, List<Serv6Status> items)> PageAsync(int page, int size, string? keyword, byte? statusLevel, int? servKindId, int? servItemId, int? servTypeId = null, CancellationToken ct = default);
    Task ValidateAsync(Serv6Status row, DbTransaction tx);
    Task EnsureNoTemplateAsync(int id, DbTransaction tx);
    Task EnsureEmptyAsync(Serv6Status row, DbTransaction tx);
}
