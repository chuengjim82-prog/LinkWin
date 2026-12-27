using System.Data.Common;
using LinkWin.Core.Dtos;
using LinkWin.Entity;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial interface IDataRoleRepository
{
    Task<GrantRows> Grants(int id, DbTransaction? tx, CancellationToken ct);
    Task Change<T>(T row, DbTransaction tx) where T : CreateDeleteFields<int, DateTime>;
}
