using System.Data.Common;
using LinkWin.Core.Dtos;
using LinkWin.Repository.Localization;
using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial class Serv4ItemAttnRepository : RepositoryBase<Serv4ItemAttn, int>, IServ4ItemAttnRepository
{
    public Serv4ItemAttnRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<Serv4ItemAttn?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);

    public async Task<(long total, List<Serv4ItemAttn> items)> PageAsync(int page, int size, string? keyword, int? servKindId, int? servItemId, int? servTypeId = null, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (servKindId is int kindId)
            select = select.Where(x => x.ServKindId == kindId);
        if (servItemId is int id)
            select = select.Where(x => x.ServItemId == id);
        if (servTypeId is int typeId)
            select = select.Where(x => x.ServTypeId == typeId);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where($"""
                (CHARINDEX(@kw,Remark)>0 OR ServAttnId IN (SELECT Id FROM dbo.tb_Base_Serv5Attn WHERE
                     CHARINDEX(@kw,AttnType)>0 OR CHARINDEX(@kw,FileType)>0 OR {DataNameStore.Bzss.Matches()})
                 OR ServStatusId IN (SELECT Id FROM dbo.tb_Base_Serv6Status WHERE IsDeleted=0
                     AND (CHARINDEX(@kw,Statuss)>0 OR {DataNameStore.Bzss.Matches()})))
                """, new { kw });
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }

    public Task<List<Serv6Status>> GetStatusesAsync(int[] ids, CancellationToken ct) =>
        Fsql.Select<Serv6Status>().Where(x => !x.IsDeleted && ids.Contains(x.Id))
            .ToListAsync(x => new Serv6Status { Id = x.Id, NameLtId = x.NameLtId, Statuss = x.Statuss }, ct);

    public async Task<Serv4ItemAttn> LockAsync(int id, DbTransaction tx) =>
        await Fsql.Select<Serv4ItemAttn>().WithTransaction(tx).Where(x => x.Id == id && !x.IsDeleted).ForUpdate().FirstAsync()
            ?? throw new BusinessException(MessageKeys.RecordDeleted, ApiCodes.NotFound);

    public Task<List<Serv5Attn>> GetDefinitionsAsync(int[] ids, CancellationToken ct) =>
        Fsql.Select<Serv5Attn>().Where(x => ids.Contains(x.Id)).ToListAsync(ct);

    public async Task PersistAsync(Serv4ItemAttn row, DbTransaction tx)
    {
        if (!row.IsDeleted)
        {
            if (row.ServItemId < 0)
                throw new BusinessException("基础服务编号无效");
            if (row.ServTypeId != 0 && !await Fsql.Select<Serv2Type>().WithTransaction(tx)
                .Where(x => x.Id == row.ServTypeId && x.ServKindId == row.ServKindId && !x.IsDeleted && x.IsActived)
                .ForUpdate().AnyAsync())
                throw new BusinessException("业务子类不适用");
            if (!await Fsql.Select<Serv5Attn>().WithTransaction(tx).Where(x => x.Id == row.ServAttnId &&
                (x.ServKindId == 0 || x.ServKindId == row.ServKindId) && !x.IsDeleted && x.IsActived).ForUpdate().AnyAsync())
                throw new BusinessException("请选择当前业务类型可用的附件定义");
            if (await Fsql.Select<Serv4ItemAttn>().WithTransaction(tx).AnyAsync(x => !x.IsDeleted && x.Id != row.Id &&
                x.ServKindId == row.ServKindId && x.ServTypeId == row.ServTypeId && x.ServItemId == row.ServItemId &&
                x.ServAttnId == row.ServAttnId && x.ServStatusId == row.ServStatusId))
                throw new BusinessException("当前范围和状态已配置该附件");
            await ServiceTemplateScope.RequireStatusAsync(Fsql, row.ServKindId, row.ServItemId, row.ServStatusId, tx, row.ServTypeId);
            await ServiceTemplateScope.RequireServiceAsync(Fsql, row.ServKindId, row.ServItemId, tx);
        }
        if (row.Id == 0)
        {
            row.CreatorId = Current.UserId;
            row.CreatorNic = Current.UserNic;
            row.CreateTime = DateTime.UtcNow;
            row.Id = checked((int)await Fsql.Insert(row).WithTransaction(tx).ExecuteIdentityAsync());
            return;
        }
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
        if (await Fsql.Update<Serv4ItemAttn>().WithTransaction(tx).SetSource(row)
            .Where(x => !x.IsDeleted).ExecuteAffrowsAsync() != 1)
            throw new BusinessException("记录已被删除，请刷新后重试");
    }
}
