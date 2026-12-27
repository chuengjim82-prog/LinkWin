using System.Data.Common;
using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Auth;
using LinkWin.Ent.Base.Basc;
using LinkWin.Entity;
using LinkWin.Repository;
using Microsoft.Extensions.DependencyInjection;

namespace LinkWin.Repo.Base.Auth;

public interface IOrganizationRepository : LinkWin.Repository.IRepository
{
    Task<User> Account(int id, DbTransaction tx);
    Task<OrgRows> Load(DbTransaction? tx, CancellationToken ct);
    Task Write<T>(T row, DbTransaction tx) where T : AuditEntity<int>;
}
