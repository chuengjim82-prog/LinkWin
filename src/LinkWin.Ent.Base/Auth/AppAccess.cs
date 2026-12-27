using FreeSql.DataAnnotations;

namespace LinkWin.Ent.Base.Auth;

public record AppAccess(int AppsId, bool IsAdmin, DateTime? BegDate, DateTime? EndDate);
