using System.Data.Common;
using FreeSql;
using LinkWin.Ent.Bzss.Base;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Core.Dtos;
using LinkWin.Repository;
using LinkWin.Repository.Localization;

namespace LinkWin.Repo.Bzss.Base;

public class Serv6StatusRepository : DataNameRepository<Serv6Status>, IServ6StatusRepository
{
    public Serv6StatusRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser, DataNameStore.Bzss, "Base.Serv6Status", "业务状态定义") { }

    public Task<Serv6Status?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    protected override bool AllowMissingName => true;
    protected override Task ValidateDeleteAsync(Serv6Status row, DbTransaction tx) => EnsureEmptyAsync(row, tx);

    public async Task ValidateAsync(Serv6Status row, DbTransaction tx)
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
        var scope = await Fsql.Select<Serv6Status>().WithTransaction(tx)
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

    public async Task EnsureNoTemplateAsync(int id, DbTransaction tx)
    {
        if (await Fsql.Select<Serv4ItemCost>().WithTransaction(tx)
            .AnyAsync(x => x.ServStatusId == id && !x.IsDeleted))
            throw new BusinessException("该业务状态已被产品服务费用引用，请先调整费用的缴费业务状态");
        if (await Fsql.Select<Serv4ItemAttn>().WithTransaction(tx)
            .AnyAsync(x => x.ServStatusId == id && !x.IsDeleted))
            throw new BusinessException("该业务状态已被产品服务附件引用，请先调整附件的业务状态");
    }

    public async Task EnsureEmptyAsync(Serv6Status row, DbTransaction tx)
    {
        await EnsureNoTemplateAsync(row.Id, tx);
        // 优先按定义 ID 检查引用；未映射的历史记录仍按业务范围和状态值检查。
        using var cmd = tx.Connection!.CreateCommand();
        cmd.Transaction = tx;
        cmd.CommandText = """
            SELECT 1 FROM dbo.tb_Base_Serv6Status d
            WHERE d.Id=@id AND (
                EXISTS (SELECT 1 FROM dbo.tb_Base_Serv6Status n WHERE n.IsDeleted=0 AND (n.ParentId=d.Id
                    OR (n.StatusLevel=d.StatusLevel AND n.ServKindId=d.ServKindId AND (d.ServTypeId=0 OR n.ServTypeId=d.ServTypeId)
                    AND d.Statusi IN (n.NxStatusiY,n.NxStatusiN))))
                OR EXISTS (SELECT 1 FROM dbo.tb_Order_BaseInfo o
                    WHERE ISNULL(o.IsDeleted,0)=0 AND (
                        d.Id IN (o.Status1Id,o.Status2Id)
                        OR EXISTS (SELECT 1 FROM dbo.tb_OdrHy_Container c
                            WHERE c.OrderId=o.Id AND c.IsDeleted=0 AND c.Status2Id=d.Id)
                        OR ((d.ServKindId=0 OR o.ServKindId=d.ServKindId)
                            AND (d.ServTypeId=0 OR o.ServTypeId=d.ServTypeId)
                            AND ((d.StatusLevel=1 AND o.Status1Id IS NULL AND o.Status1i=d.Statusi)
                              OR (d.StatusLevel=2 AND o.Status2Id IS NULL AND o.Status2i=d.Statusi)
                              OR (d.StatusLevel=2 AND d.ObjectType=2 AND EXISTS (
                                  SELECT 1 FROM dbo.tb_OdrHy_Container c WHERE c.OrderId=o.Id
                                  AND c.IsDeleted=0 AND c.Status2Id IS NULL AND c.Status2i=d.Statusi)))))))
            """;
        var id = cmd.CreateParameter();
        id.ParameterName = "@id";
        id.Value = row.Id;
        cmd.Parameters.Add(id);
        if (await cmd.ExecuteScalarAsync() != null)
            throw new BusinessException("该状态已被其他状态或订单使用，不能删除或修改状态标识");
    }

    public async Task<(long total, List<Serv6Status> items)> PageAsync(int page, int size, string? keyword, byte? statusLevel, int? servKindId, int? servItemId, int? servTypeId = null, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (statusLevel is byte level)
            select = select.Where(x => x.StatusLevel == level);
        if (servKindId is int kindId)
            select = select.Where(x => x.ServKindId == kindId || x.ServKindId == 0);
        if (servItemId is int itemId)
            select = select.Where(x => x.ServItemId == itemId);
        if (servTypeId is int typeId)
            select = select.Where(x => x.ServTypeId == typeId);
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
