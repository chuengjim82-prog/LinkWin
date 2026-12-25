using System.Data.Common;
using LinkWin.Repository.Localization;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Repo.Base.Auth;

public partial class DataInfoRepository
{
    public Task<HierarchySession<DataInfo>> OpenHierarchyAsync(DbTransaction tx)
        => HierarchySession<DataInfo>.OpenAsync(Fsql, tx, Current);

    public Task<int> NameAreaAsync(DbTransaction tx, int? nameLtId)
        => DataNameStore.Public.RequireAreaAsync(tx, "Auth.DataInfo", nameLtId);

    public Task<bool> AppExistsAsync(int appsId, DbTransaction tx)
        => Fsql.Select<AppsInfo>().WithTransaction(tx).AnyAsync(x => x.Id == appsId && !x.IsDeleted);

    public async Task<bool> IsReferencedAsync(int id, DbTransaction tx)
    {
        using var cmd = tx.Connection!.CreateCommand();
        cmd.Transaction = tx;
        cmd.CommandText = """
            SELECT CASE WHEN EXISTS (SELECT 1 FROM dbo.tb_Auth_CrudInfo WHERE DataInfoId=@id AND IsDeleted=0)
                OR EXISTS (SELECT 1 FROM dbo.tb_Auth_DataRoleRule WHERE DataInfoId=@id AND IsDeleted=0)
                THEN 1 ELSE 0 END
            """;
        var parameter = cmd.CreateParameter();
        parameter.ParameterName = "@id";
        parameter.Value = id;
        cmd.Parameters.Add(parameter);
        return (int)(await cmd.ExecuteScalarAsync())! == 1;
    }
}
