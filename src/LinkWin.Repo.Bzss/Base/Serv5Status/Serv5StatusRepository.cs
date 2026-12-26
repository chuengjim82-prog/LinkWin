using System.Data.Common;
using FreeSql;
using LinkWin.Ent.Bzss.Base;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Core.Dtos;
using LinkWin.Repository;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Bzss.Base;

public class Serv5StatusRepository : DataNameRepository<Serv5Status>, IServ5StatusRepository
{
    public Serv5StatusRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser, DataNameStore.Bzss, "Base.Serv5Status", "业务状态定义") { }

    public Task<Serv5Status?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    protected override bool AllowMissingName => true;
    protected override Task ValidateDeleteAsync(Serv5Status row, DbTransaction tx) => EnsureEmptyAsync(row, tx);

    public async Task ValidateAsync(Serv5Status row, DbTransaction tx)
    {
        if (row.ServKindId > 0 && !await Fsql.Select<Serv1Kind>().WithTransaction(tx)
            .AnyAsync(x => x.Id == row.ServKindId && !x.IsDeleted && (!row.IsActived || x.IsActived)))
            throw new BusinessException("业务类型不存在或已停用");
        if (row.ServTypeId > 0 && !await Fsql.Select<Serv2Type>().WithTransaction(tx)
            .AnyAsync(x => x.Id == row.ServTypeId && x.ServKindId == row.ServKindId && !x.IsDeleted && (!row.IsActived || x.IsActived)))
            throw new BusinessException("请选择当前业务类型下的有效业务子类");
        if (row.ServItemId != 0 && (row.StatusLevel != 2 || row.ServKindId <= 0 ||
            !await Fsql.Select<Serv4Item>().WithTransaction(tx)
                .AnyAsync(x => x.Id == row.ServItemId && x.ServKindId == row.ServKindId && !x.IsDeleted && (!row.IsActived || x.IsActived))))
            throw new BusinessException("请选择当前业务类型下的有效基础服务，一级状态须为通用");
        var scope = await Fsql.Select<Serv5Status>().WithTransaction(tx)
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

    public async Task EnsureEmptyAsync(Serv5Status row, DbTransaction tx)
    {
        // 上级状态通过主键关联，订单及货柜通过状态值关联。
        using var cmd = tx.Connection!.CreateCommand();
        cmd.Transaction = tx;
        cmd.CommandText = """
            SELECT 1 FROM dbo.tb_Base_Serv5Status d
            WHERE d.Id=@id AND (
                EXISTS (SELECT 1 FROM dbo.tb_Base_Serv5Status n WHERE n.IsDeleted=0 AND (n.ParentId=d.Id
                    OR (n.StatusLevel=d.StatusLevel AND n.ServKindId=d.ServKindId AND (d.ServTypeId=0 OR n.ServTypeId=d.ServTypeId)
                    AND d.Statusi IN (n.NxStatusiY,n.NxStatusiN))))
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
            throw new BusinessException("该状态已被其他状态或订单使用，不能删除或修改状态标识");
    }

    public async Task<(long total, List<Serv5Status> items)> PageAsync(int page, int size, string? keyword, byte? statusLevel, int? servKindId, int? servItemId, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (statusLevel is byte level)
            select = select.Where(x => x.StatusLevel == level);
        if (servKindId is int kindId)
            select = select.Where(x => x.ServKindId == kindId || x.ServKindId == 0);
        if (servItemId is int itemId)
            select = select.Where(x => x.ServItemId == itemId);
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
