using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Base.Auth;
using LinkWin.Ent.Base.Basc;
using LinkWin.Repository;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Base.Auth;

public record UserLinks(int UserId, int EmployeeId, string? EmployeeName, string? CompanyName, int? DepartmentText, string? DepartmentCn,
    List<(string? Code,int TextId, string? TextCn)> Apps);
