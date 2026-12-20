using System.Data.Common;
using LinkWin.Ent.Base.Base;

namespace LinkWin.Repo.Base.Base;

public interface IReferenceRepository<T> where T : ReferenceRow, new()
{
    Task<T> LockAsync(int id, DbTransaction tx);
    Task<int> AreaAsync(T row, DbTransaction tx);
    Task PersistAsync(T row, DbTransaction tx);
}
