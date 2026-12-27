using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;
using LinkWin.Repository.Localization;
using System.Data.Common;
using System.Security.Cryptography;
using System.Text.Json;

namespace LinkWin.Repo.Base.Auth;

public record CrudGrantChange(string Version, int[] Add, int[] Remove, MemberChange[] Members, int[] RemoveUsers);
