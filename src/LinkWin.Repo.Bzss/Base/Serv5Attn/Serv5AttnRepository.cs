using System.Data.Common;
using LinkWin.Core.Dtos;
using LinkWin.Repository.Localization;
using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial class Serv5AttnRepository : RepositoryBase<Serv5Attn, int>, IServ5AttnRepository
{
    public Serv5AttnRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<Serv5Attn?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);

    public async Task<(long total, List<Serv5Attn> items)> PageAsync(int page, int size, string? keyword, int? servKindId, bool? isActived, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        if (servKindId is int kindId)
            select = select.Where(x => x.ServKindId == kindId);
        if (isActived is bool active) select = select.Where(x => x.IsActived == active);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where($"""
                (CHARINDEX(@kw,AttnType)>0 OR CHARINDEX(@kw,FileType)>0 OR CHARINDEX(@kw,Remark)>0
                 OR {DataNameStore.Bzss.Matches()})
                """, new { kw });
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderBy(x => x.SortIndex).OrderBy(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }

    public async Task<Serv5Attn> LockAsync(int id, DbTransaction tx) =>
        await Fsql.Select<Serv5Attn>().WithTransaction(tx).Where(x => x.Id == id && !x.IsDeleted).ForUpdate().FirstAsync()
            ?? throw new BusinessException(MessageKeys.RecordDeleted, ApiCodes.NotFound);

    public async Task<int> AreaAsync(Serv5Attn row, DbTransaction tx)
    {
        var area = await DataNameStore.Bzss.RequireAreaAsync(tx, "Base.Serv5Attn", row.NameLtId > 0 ? row.NameLtId : null);
        if (row.NameLtId > 0 && await Fsql.Select<Serv5Attn>().WithTransaction(tx)
            .AnyAsync(x => !x.IsDeleted && x.Id != row.Id && x.NameLtId == row.NameLtId))
            throw new BusinessException("多条记录关联同一名称，请先修复关联");
        return area;
    }

    public async Task RequireUnusedAsync(int id, DbTransaction tx)
    {
        if (await Fsql.Select<Serv4ItemAttn>().WithTransaction(tx).AnyAsync(x => x.ServAttnId == id))
            throw new BusinessException("附件定义已有配置或历史引用，不能删除、修改编码或业务类型，可停用");
    }

    public async Task PersistAsync(Serv5Attn row, DbTransaction tx)
    {
        if (!row.IsDeleted)
        {
            if (row.ServKindId != 0 && !await Fsql.Select<Serv1Kind>().WithTransaction(tx)
                .Where(x => x.Id == row.ServKindId && !x.IsDeleted).ForUpdate().AnyAsync())
                throw new BusinessException("业务类型不存在");
            if (await Fsql.Select<Serv5Attn>().WithTransaction(tx).AnyAsync(x => !x.IsDeleted &&
                x.Id != row.Id && x.ServKindId == row.ServKindId && x.AttnType == row.AttnType))
                throw new BusinessException("该业务类型的附件编码已存在");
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
        if (await Fsql.Update<Serv5Attn>().WithTransaction(tx).SetSource(row)
            .Where(x => !x.IsDeleted).ExecuteAffrowsAsync() != 1)
            throw new BusinessException("记录已被删除，请刷新后重试");
    }
}
