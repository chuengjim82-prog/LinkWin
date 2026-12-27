using System.Data.Common;
using LinkWin.Core.Dtos;
using LinkWin.Core.Localization;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Bzss.Base;

public partial class SupplierRepository
{
    private sealed class NameWriter(IFreeSql orm, ICurrentUser user)
        : DataNameRepository<Supplier>(orm, user, DataNameStore.Bzss, "Base.Supplier", "供应商") { }

    private readonly NameWriter _writer;

    public async Task<Supplier> PrepareAsync(int? id, DbTransaction tx)
    {
        var row = id.HasValue ? await _writer.LockAsync(id.Value, tx) : new Supplier();
        await RequireCreatorAsync(id.HasValue ? row.CreatorId : Current.UserId);
        return row;
    }

    public Task<int> NameAreaAsync(DbTransaction tx, Supplier row) => _writer.NameAreaAsync(tx, row);
    public Task InsertAsync(Supplier row, DbTransaction tx) => _writer.InsertAsync(row, tx);
    public Task SaveAsync(Supplier row, DbTransaction tx) => _writer.SaveAsync(row, tx);

    public async Task<Action> DeleteNamedAsync(int id, ILanguageWriteSession session)
    {
        await PrepareAsync(id, session.Transaction);
        var audit = await _writer.DeleteNamedAsync(id, session);
        await ReplaceTypesAsync(id, [], session.Transaction);
        return audit;
    }

    public Task<List<SupplierType>> TypesAsync(int[] ids, CancellationToken ct) =>
        Fsql.Select<SupplierType>().Where(t => ids.Contains(t.SupplierId) && !t.IsDeleted && t.IsActived)
            .OrderBy(t => t.Id).ToListAsync(ct);

    // 调用方已锁定供应商主记录。只修改有变化的类别，保留未变更关联的创建信息。
    public async Task ReplaceTypesAsync(int id, string[] types, DbTransaction tx)
    {
        var existing = await Fsql.Select<SupplierType>().WithTransaction(tx)
            .Where(t => t.SupplierId == id && !t.IsDeleted).ToListAsync();
        var selected = types.ToHashSet(StringComparer.OrdinalIgnoreCase);
        var now = DateTime.UtcNow;
        foreach (var link in existing)
        {
            if (!selected.Remove(link.SuppType))
            {
                link.IsDeleted = true;
                link.DeleterId = Current.UserId;
                link.DeleterNic = Current.UserNic;
                link.DeleteTime = now;
            }
            else if (!link.IsActived)
            {
                link.IsActived = true;
                link.UpdaterId = Current.UserId;
                link.UpdaterNic = Current.UserNic;
                link.UpdateTime = now;
            }
            else continue;
            await Fsql.Update<SupplierType>().WithTransaction(tx).SetSource(link).ExecuteAffrowsAsync();
        }

        if (selected.Count == 0) return;
        var codes = await Fsql.Ado.QueryAsync<string>(tx, """
            SELECT i.ItemCode
            FROM LinkWinBase.dbo.tb_Basc_OptionItem AS i
            WHERE i.IsDeleted = 0 AND i.KindId = (
                SELECT TOP (1) k.Id
                FROM LinkWinBase.dbo.tb_Basc_OptionKind AS k
                WHERE k.KindCode = 'SuppType' AND k.IsDeleted = 0
                  AND (k.AppsId = 0 OR k.AppsId = (
                      SELECT Id FROM LinkWinBase.dbo.tb_Auth_AppsInfo
                      WHERE AppsCode = 'BZSS' AND IsDeleted = 0
                  ))
                ORDER BY k.AppsId DESC
            )
            """);
        if (selected.Except(codes, StringComparer.Ordinal).Any())
            throw new BusinessException("供应商类别无效，请刷新后重新选择");

        var additions = selected.Select(code => new SupplierType
        {
            SupplierId = id,
            SuppType = code,
            IsActived = true,
            CreatorId = Current.UserId,
            CreatorNic = Current.UserNic,
            CreateTime = now
        }).ToList();
        await Fsql.Insert(additions).WithTransaction(tx).ExecuteAffrowsAsync();
    }
}
