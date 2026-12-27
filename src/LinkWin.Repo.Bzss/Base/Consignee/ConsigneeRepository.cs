using LinkWin.Core.Dtos;
using FreeSql;
using Microsoft.Extensions.DependencyInjection;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repository;

namespace LinkWin.Repo.Bzss.Base;

public partial class ConsigneeRepository : RepositoryBase<Consignee, int>, IConsigneeRepository
{
    public ConsigneeRepository(
        [FromKeyedServices(DbKeys.Bzss)] IFreeSql fsql,
        ICurrentUser currentUser)
        : base(fsql, currentUser) { }

    public Task<Consignee?> GetAsync(int id, CancellationToken ct = default) => GetByIdAsync(id, ct);
    public Task<int> UpdateAsync(Consignee entity, Consignee? before = null) => UpdateEntityAsync(entity, before);

    public async Task<(long total, List<Consignee> items)> PageAsync(int page, int size, string? keyword, CancellationToken ct = default)
    {
        var select = Repo.Select.Where(x => !x.IsDeleted);
        var kw = KeywordQueryExtensions.Normalize(keyword);
        if (kw != null)
        {
            select = select.Where(x =>
                (x.Code != null && x.Code.StartsWith(kw)) ||
                (x.NameEn != null && x.NameEn.Contains(kw)) ||
                (x.NameLc != null && x.NameLc.Contains(kw)) ||
                (x.CustRegNo != null && x.CustRegNo.Contains(kw)) ||
                (x.CustVatNo != null && x.CustVatNo.Contains(kw)) ||
                (x.Contact != null && x.Contact.Contains(kw)) ||
                (x.Phone != null && x.Phone.Contains(kw)) ||
                (x.Address != null && x.Address.Contains(kw)) ||
                (x.Remark != null && x.Remark.Contains(kw)));
        }
        var total = await select.CountAsync(ct);
        var items = await select.OrderByDescending(x => x.CreateTime).OrderByDescending(x => x.Id).Page(page, size).ToListAsync(ct);
        return (total, items);
    }

    public async Task<int> InsertWithFilesAsync(Consignee entity, IReadOnlyList<string> attnTypes, bool fromBill = false)
    {
        using var unit = Fsql.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        if (fromBill)
        {
            // 核对期间其他人也可能新增同名档案。锁至事务提交，不重复生成附件行。
            var matches = await Fsql.Ado.QueryAsync<Consignee>(tx, """
                SELECT Id,NameEn,Code,IsActived FROM dbo.tb_Base_Consignee WITH(UPDLOCK,HOLDLOCK)
                WHERE IsDeleted=0 AND (UPPER(REPLACE(NameEn,' ',''))=UPPER(REPLACE(@NameEn,' ','')) OR Code=@Code)
                """, new { entity.NameEn,entity.Code });
            var same = matches.Where(x => string.Equals(System.Text.RegularExpressions.Regex.Replace(x.NameEn.Trim(), @"\s+", " "),
                entity.NameEn,StringComparison.OrdinalIgnoreCase)).ToList();
            if (same.Count > 1) throw new BusinessException("存在同名收件人，请重新核对并手动选择");
            if (same.Count == 1)
            {
                if (!same[0].IsActived) throw new BusinessException("同名收件人已停用，请先在收件人档案中核对");
                unit.Commit();
                return same[0].Id;
            }
            if (matches.Any(x => string.Equals(x.Code,entity.Code,StringComparison.OrdinalIgnoreCase)))
                throw new BusinessException("收件人编码已存在，请修改编码");
        }
        var now = DateTime.UtcNow;
        entity.IsDeleted = false;
        entity.CreatorId = Current.UserId;
        entity.CreatorNic = Current.UserNic;
        entity.CreateTime = now;
        var id = checked((int)await Fsql.Insert(entity).WithTransaction(tx).ExecuteIdentityAsync());
        var rows = attnTypes.Select(type => new ConsigneeCr
        {
            ConsigneeId = id,
            AttnType = type,
            FormFileId = 0,
            IsDeleted = false,
            CreatorId = Current.UserId,
            CreatorNic = Current.UserNic,
            CreateTime = now
        }).ToList();
        var inserted=await Fsql.Insert(rows).WithTransaction(tx).ExecuteInsertedAsync();
        unit.Commit();
        entity.Id=id;
        AuditChanges.Record(null,entity);
        foreach(var row in inserted) AuditChanges.Record(null,row);
        return id;
    }

    public async Task<int> SoftDeleteAsync(int id)
    {
        using var unit = Fsql.CreateUnitOfWork();
        var tx = unit.GetOrBeginTransaction();
        var entity = await Fsql.Select<Consignee>().WithTransaction(tx)
            .Where(x => x.Id == id && !x.IsDeleted)
            .ForUpdate().FirstAsync();
        if (entity == null) return 0;
        var now = DateTime.UtcNow;
        var files=await Fsql.Select<ConsigneeCr>().WithTransaction(tx).Where(x=>x.ConsigneeId==id && !x.IsDeleted).ForUpdate().ToListAsync();
        var count = await Fsql.Update<Consignee>().WithTransaction(tx)
            .Set(x => x.IsDeleted, true)
            .Set(x => x.DeleterId, Current.UserId)
            .Set(x => x.DeleterNic, Current.UserNic)
            .Set(x => x.DeleteTime, now)
            .Where(x => x.Id == id && !x.IsDeleted)
            .ExecuteAffrowsAsync();
        if (count == 0) return 0;
        await Fsql.Update<ConsigneeCr>().WithTransaction(tx)
            .Set(x => x.IsDeleted, true)
            .Set(x => x.DeleterId, Current.UserId)
            .Set(x => x.DeleterNic, Current.UserNic)
            .Set(x => x.DeleteTime, now)
            .Where(x => x.ConsigneeId == id && !x.IsDeleted)
            .ExecuteAffrowsAsync();
        unit.Commit();
        var prior=AuditChanges.Copy(entity);
        entity.IsDeleted=true;
        entity.DeleterId=Current.UserId;
        entity.DeleterNic=Current.UserNic;
        entity.DeleteTime=now;
        AuditChanges.Record(prior,entity);
        foreach(var file in files)
        {
            var old=AuditChanges.Copy(file);
            file.IsDeleted=true;
            file.DeleterId=Current.UserId;
            file.DeleterNic=Current.UserNic;
            file.DeleteTime=now;
            AuditChanges.Record(old,file);
        }
        return 1;
    }

    public Task<List<ConsigneeCr>> ListFilesAsync(IReadOnlyCollection<int> consigneeIds, CancellationToken ct = default)
    {
        if (consigneeIds.Count == 0) return Task.FromResult(new List<ConsigneeCr>());
        return Fsql.Select<ConsigneeCr>()
            .Where(x => !x.IsDeleted && x.ConsigneeId != null && consigneeIds.Contains(x.ConsigneeId.Value))
            .OrderBy(x => x.Id)
            .ToListAsync(ct);
    }

    public async Task<ConsigneeCr?> GetFileAsync(int id)
        => await Fsql.Select<ConsigneeCr>().Where(x => x.Id == id && !x.IsDeleted).FirstAsync();

    public async Task BindFileAsync(ConsigneeCr entity)
    {
        entity.UpdaterId = Current.UserId;
        entity.UpdaterNic = Current.UserNic;
        entity.UpdateTime = DateTime.UtcNow;
        var before = await GetFileAsync(entity.Id);
        var count = await Fsql.Update<ConsigneeCr>().SetSource(entity)
            .Where(x => !x.IsDeleted).ExecuteAffrowsAsync();
        if (count == 0) throw new BusinessException("文件记录不存在或已删除", ApiCodes.NotFound);
        AuditChanges.Record(before, entity);
    }
}
