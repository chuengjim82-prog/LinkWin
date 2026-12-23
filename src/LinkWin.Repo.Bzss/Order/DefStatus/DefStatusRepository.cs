using System.Data.Common;
using FreeSql;
using LinkWin.Ent.Bzss.Base;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Order;
using LinkWin.Repository;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Bzss.Order;

public class DefStatusRepository : RepositoryBase<DefStatus, int>, IDefStatusRepository
{
    public DefStatusRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<DefStatus?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public async Task<DefStatus> LockAsync(int id, DbTransaction tx) =>
        await Fsql.Select<DefStatus>().WithTransaction(tx).Where(x => x.Id == id && !x.IsDeleted)
            .ForUpdate().FirstAsync() ?? throw new BusinessException("订单状态不存在或已删除，请刷新后重试", ApiCodes.NotFound);

    public async Task<int> NameAreaAsync(DbTransaction tx, DefStatus row)
    {
        var area = await DataNameStore.Bzss.RequireAreaAsync(tx, "Order.DefStatus", row.NameLtId == 0 ? null : row.NameLtId);
        if (row.NameLtId != 0 && await Fsql.Select<DefStatus>().WithTransaction(tx)
            .AnyAsync(x => x.Id != row.Id && !x.IsDeleted && x.NameLtId == row.NameLtId))
            throw new BusinessException("多个订单状态关联同一名称，请先修复关联");
        return area;
    }

    public async Task InsertAsync(DefStatus row, DbTransaction tx)
    {
        row.CreatorId = Current.UserId;
        row.CreatorNic = Current.UserNic;
        row.CreateTime = DateTime.UtcNow;
        row.Id = checked((int)await Fsql.Insert(row).WithTransaction(tx).ExecuteIdentityAsync());
    }

    public async Task ValidateAsync(DefStatus row, DbTransaction tx)
    {
        if (row.ServKindId > 0 && !await Fsql.Select<Serv1Kind>().WithTransaction(tx)
            .AnyAsync(x => x.Id == row.ServKindId && !x.IsDeleted && (!row.IsActived || x.IsActived)))
            throw new BusinessException("业务类型不存在或已停用");
        if (row.ServTypeId > 0 && !await Fsql.Select<Serv2Type>().WithTransaction(tx)
            .AnyAsync(x => x.Id == row.ServTypeId && x.ServKindId == row.ServKindId && !x.IsDeleted && (!row.IsActived || x.IsActived)))
            throw new BusinessException("请选择当前业务类型下的有效业务子类");
        var scope = await Fsql.Select<DefStatus>().WithTransaction(tx)
            .Where(x => !x.IsDeleted && x.Id != row.Id && x.ServKindId == row.ServKindId
                && (x.ServTypeId == row.ServTypeId || x.ServTypeId == 0)).ToListAsync();
        if (row.StatusLevel == 2 && !scope.Any(x => x.Id == row.ParentId && x.StatusLevel == 1 && (!row.IsActived || x.IsActived)))
            throw new BusinessException("请选择同一业务范围的一级状态");
        var peers = scope.Where(x => x.StatusLevel == row.StatusLevel);
        if (peers.Any(x => x.ServTypeId == row.ServTypeId && (x.Statusi == row.Statusi ||
            string.Equals(x.Statuss, row.Statuss, StringComparison.OrdinalIgnoreCase))))
            throw new BusinessException("同一业务范围和层级下的状态值或状态码重复");
        foreach (var next in new[] { row.NxStatusiY, row.NxStatusiN })
            if (next != 0 && (row.IsFinished || next == row.Statusi || !peers.Any(x => x.Statusi == next && (!row.IsActived || x.IsActived))))
                throw new BusinessException("下一状态须为同层级的其他有效状态，结束状态请填 0");
    }

    public async Task EnsureEmptyAsync(DefStatus row, DbTransaction tx)
    {
        // 服务通过主键关联，订单及货柜通过状态值关联。
        using var cmd = tx.Connection!.CreateCommand();
        cmd.Transaction = tx;
        cmd.CommandText = """
            SELECT 1 FROM dbo.tb_Order_DefStatus d
            WHERE d.Id=@id AND (
                EXISTS (SELECT 1 FROM dbo.tb_Order_DefStatus n WHERE n.IsDeleted=0 AND (n.ParentId=d.Id
                    OR (n.StatusLevel=d.StatusLevel AND n.ServKindId=d.ServKindId AND (d.ServTypeId=0 OR n.ServTypeId=d.ServTypeId)
                    AND d.Statusi IN (n.NxStatusiY,n.NxStatusiN))))
                OR EXISTS (SELECT 1 FROM dbo.tb_Base_Serv4ItemStatus s WITH(UPDLOCK,HOLDLOCK)
                        WHERE s.DefStatusId=d.Id AND s.IsDeleted=0)
                OR EXISTS (SELECT 1 FROM dbo.tb_Order_BaseInfo o
                    WHERE ISNULL(o.IsDeleted,0)=0 AND (d.ServKindId=0 OR o.ServKindId=d.ServKindId)
                      AND (d.ServTypeId=0 OR o.ServTypeId=d.ServTypeId)
                      AND ((d.Statusi=CASE WHEN d.StatusLevel=1 THEN o.Statusi ELSE o.Status1 END)
                        OR (d.ObjectType=2 AND EXISTS (SELECT 1 FROM dbo.tb_OdrHy_Container c
                            WHERE c.OrderId=o.Id AND c.IsDeleted=0 AND c.Statusi=d.Statusi)))))
            """;
        var id = cmd.CreateParameter();
        id.ParameterName = "@id";
        id.Value = row.Id;
        cmd.Parameters.Add(id);
        if (await cmd.ExecuteScalarAsync() != null)
            throw new BusinessException("该状态已被服务或订单使用，不能删除或修改状态标识");
    }

    public async Task SaveAsync(DefStatus row, DbTransaction tx)
    {
        if (row.IsDeleted)
        {
            row.DeleterId = Current.UserId;
            row.DeleterNic = Current.UserNic;
            row.DeleteTime = DateTime.UtcNow;
        }
        else
        {
            row.UpdaterId = Current.UserId;
            row.UpdaterNic = Current.UserNic;
            row.UpdateTime = DateTime.UtcNow;
        }
        if (await Fsql.Update<DefStatus>().WithTransaction(tx).SetSource(row)
            .Where(x => !x.IsDeleted).ExecuteAffrowsAsync() != 1)
            throw new BusinessException("订单状态已变更，请刷新后重试");
    }

    public async Task<(long total, List<DefStatus> items)> PageAsync(int page, int size, string? keyword, byte? statusLevel, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (statusLevel is byte level)
            select = select.Where(x => x.StatusLevel == level);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where("(CHARINDEX(@kw,Statuss)>0 OR CHARINDEX(@kw,Remark)>0 OR CHARINDEX(@kw,CONVERT(varchar(12),Statusi))>0 OR "
                + DataNameStore.Bzss.Matches() + ")", new { kw });
        }
        var total = await select.CountAsync(ct);
        // 按排序号升序。相同排序号再按编号稳定分页。
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }

}
