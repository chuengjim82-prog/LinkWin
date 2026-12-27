using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;
using LinkWin.Repository.Localization;
using System.Data.Common;
using System.Security.Cryptography;
using System.Text.Json;

namespace LinkWin.Repo.Base.Auth;

public partial interface ICrudRoleRepository
{
    Task<CrudGrantRows> ReadGrants(int roleId, CancellationToken ct);
    Task<int> SaveGrants(int roleId, CrudGrantChange change, CancellationToken ct);
}
