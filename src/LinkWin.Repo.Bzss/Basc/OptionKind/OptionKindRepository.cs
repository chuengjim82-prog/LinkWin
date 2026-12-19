using System.Data.Common;
using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Basc;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Basc;

public partial class OptionKindRepository : RepositoryBase<OptionKind, int>, IOptionKindRepository
{
    public OptionKindRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<OptionKind?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public Task<OptionKind> LockAsync(int id, DbTransaction tx) => LockKindAsync(Fsql, id, tx);

    private static async Task<OptionKind> LockKindAsync(IFreeSql orm, int id, DbTransaction tx) =>
        await orm.Select<OptionKind>().WithTransaction(tx).Where(x => x.Id == id && !x.IsDeleted)
            .ForUpdate().FirstAsync() ?? throw new BusinessException("选项类别不存在或已删除，请刷新后重试", ApiCodes.NotFound);

    // 项目新增、移动和类别删除锁定同一条类别记录，避免产生孤立项目。
    internal static async Task<T> WithActiveKindAsync<T>(IFreeSql orm, int id, Func<DbTransaction, Task<T>> write)
    {
        using var unit = orm.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        await LockKindAsync(orm, id, tx);
        var result = await write(tx);
        unit.Commit();
        return result;
    }

    public async Task<int> NameAreaAsync(DbTransaction tx, OptionKind row)
    {
        using var cmd = tx.Connection!.CreateCommand();
        cmd.Transaction = tx;
        cmd.CommandText = """
            SELECT a.Id FROM LinkWinBase.dbo.tb_Basc_LangArea a
            JOIN LinkWinBase.dbo.tb_Auth_AppsInfo app ON app.Id=a.AppsId AND app.IsDeleted=0
            WHERE app.AppsCode='BZSS' AND a.AreaCode='Basc.OptionKind' AND a.IsDeleted=0 AND a.AreaType=3
              AND (@name IS NULL OR EXISTS (SELECT 1 FROM LinkWinBase.dbo.tb_Basc_LangText t
                  WHERE t.Id=@name AND t.AreaId=a.Id AND t.IsDeleted=0))
            """;
        var name = cmd.CreateParameter();
        name.ParameterName = "@name";
        name.DbType = System.Data.DbType.Int32;
        name.Value = (object?)row.NameLtId ?? DBNull.Value;
        cmd.Parameters.Add(name);
        int area;
        await using (var reader = await cmd.ExecuteReaderAsync())
        {
            if (!await reader.ReadAsync()) throw new BusinessException("请检查 BZSS 数据模块 Basc.OptionKind 和类别名称关联");
            area = reader.GetInt32(0);
            if (await reader.ReadAsync()) throw new BusinessException("选项类别语言模块重复");
        }
        if (row.NameLtId is int textId && await Fsql.Select<OptionKind>().WithTransaction(tx)
            .AnyAsync(x => x.Id != row.Id && !x.IsDeleted && x.NameLtId == textId))
            throw new BusinessException("多个类别关联同一名称，请先修复关联");
        return area;
    }

    public async Task InsertAsync(OptionKind row, DbTransaction tx)
    {
        row.CreatorId = Current.UserId;
        row.CreatorNic = Current.UserNic;
        row.CreateTime = DateTime.UtcNow;
        row.Id = checked((int)await Fsql.Insert(row).WithTransaction(tx).ExecuteIdentityAsync());
    }

    public async Task EnsureEmptyAsync(int id, DbTransaction tx)
    {
        if (await Fsql.Select<OptionItem>().WithTransaction(tx).AnyAsync(x => x.KindId == id && !x.IsDeleted))
            throw new BusinessException("该类别下仍有选项项目，请先移至其他类别或删除后再试");
    }

    public async Task SaveAsync(OptionKind row, DbTransaction tx, bool created = false)
    {
        if (row.IsDeleted)
        {
            row.DeleterId = Current.UserId;
            row.DeleterNic = Current.UserNic;
            row.DeleteTime = DateTime.UtcNow;
        }
        else if (!created)
        {
            row.UpdaterId = Current.UserId;
            row.UpdaterNic = Current.UserNic;
            row.UpdateTime = DateTime.UtcNow;
        }
        if (await Fsql.Update<OptionKind>().WithTransaction(tx).SetSource(row)
            .Where(x => !x.IsDeleted).ExecuteAffrowsAsync() != 1)
            throw new BusinessException("选项类别已变更，请刷新后重试");
    }

    public async Task<(long total, List<OptionKind> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where("""
                (CHARINDEX(@kw,KindCode)=1 OR CHARINDEX(@kw,Remark)>0 OR NameLtId IN (
                    SELECT t.Id FROM LinkWinBase.dbo.tb_Basc_LangText t
                    WHERE t.IsDeleted=0 AND (CHARINDEX(@kw,t.DefaultVal)>0 OR EXISTS (
                        SELECT 1 FROM LinkWinBase.dbo.tb_Basc_LangTextItem i
                        JOIN LinkWinBase.dbo.tb_Basc_Language l ON l.Id=i.LanguageId AND l.IsDeleted=0 AND l.IsActived=1
                        WHERE i.LangTextId=t.Id AND i.IsDeleted=0 AND CHARINDEX(@kw,i.LangTextVal)>0))))
                """, new { kw });
        }
        var total = await select.CountAsync(ct);
        // 按排序号升序。相同排序号再按编号稳定分页。
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }

}
