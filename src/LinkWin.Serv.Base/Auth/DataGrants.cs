using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Ent.Base.Auth;
using LinkWin.Entity;
using LinkWin.Repo.Base.Auth;
using LinkWin.Repository;

namespace LinkWin.Serv.Base.Auth;

public partial interface IDataRoleService
{
    Task<object> Grants(int role, CancellationToken ct);
    Task<int> BatchRules(int role, DataRuleBatch input, CancellationToken ct);
    Task<int> ChangeGrant(int role, bool member, DataGrant grant, bool remove);
}

public partial class DataRoleService
{
    private static List<OrgOption> Departments(OrgRows org) => org.Departments
        .Where(d => d.IsActived).Select(d => new OrgOption(d.Id, d.DeptCode)).ToList();
    private static List<OrgOption> Employees(OrgRows org) => org.Employees
        .Where(e => e.EmpStatus == 1).Select(e => new OrgOption(e.Id, $"{e.EmpCode} · {e.EmpName}")).ToList();

    public async Task<object> Grants(int role, CancellationToken ct)
    {
        var rows = await repo.Grants(role, null, ct);
        var org = await organization.Load(null, ct);
        var names = await texts.GetListAsync(rows.Resources.Select(x => x.NameLtId)
            .Concat(org.Departments.Select(x => x.NameLtId)), ct);
        return new
        {
            rows.ReadOnlyReason,
            Members = rows.Members.Select(x => new { x.Id, x.AuthUserId, x.BegDate, x.EndDate }),
            Rules = rows.Rules.Select(x => new
            {
                x.Id, x.DataInfoId, x.ScopeType, x.IsActived, x.Remark,
                Targets = rows.Items.Where(i => i.DataRoleRuleId == x.Id)
                    .Select(i => new { i.TargetDataId, i.IncludeChildren, i.IsActived })
            }),
            Users = org.Users.Where(u => rows.Users.Contains(u.Value)),
            Resources = rows.Resources.Where(r => r.DataType == 2).Select(r => new
            {
                Value = r.Id, r.ParentId, Label = r.DataCode + " · " + names.GetValueOrDefault(r.NameLtId)?.DisplayName
            }),
            Directories = rows.Resources.Where(r => r.DataType == 1).Select(r => new
            {
                Value = r.Id, r.ParentId, Label = r.DataCode + " · " + names.GetValueOrDefault(r.NameLtId)?.DisplayName
            }),
            org.Companies,
            Departments = org.Departments.Where(d => d.IsActived)
                .Select(d => new OrgOption(d.Id, d.DeptCode + " · " + names.GetValueOrDefault(d.NameLtId)?.DisplayName)),
            Employees = Employees(org)
        };
    }

    public Task<int> ChangeGrant(int role, bool member, DataGrant grant, bool remove)
        => Write(role, member, grant, remove, null, default);

    public Task<int> BatchRules(int role, DataRuleBatch input, CancellationToken ct)
    {
        if (input.Resources is not { Length: > 0 } ||
            input.Resources.Any(r => r == null || r.DataInfoId <= 0 || r.ExpectedRuleId < 0) ||
            input.Resources.DistinctBy(r => r.DataInfoId).Count() != input.Resources.Length)
            throw new BusinessException("请选择有效且不重复的数据资源");
        return Write(role, false, new(0, 0, null, null, 0, input.ScopeType, input.IsActived,
            input.Remark, input.Targets), false, input.Resources, ct);
    }

    private async Task<int> Write(int role, bool member, DataGrant grant, bool remove,
        RuleSelection[]? batch, CancellationToken ct)
    {
        var changes = new List<(object? Before, object After)>();
        var result = await texts.InTransactionAsync(async session =>
        {
            var tx = session.Transaction;
            var rows = await repo.Grants(role, tx, ct);
            await repo.CheckRoleWrite(tx, rows.Role, "grant",
                member && !remove ? grant.AuthUserId : null,
                member || remove ? [] : batch?.Select(x => x.DataInfoId).ToArray() ?? [grant.DataInfoId]);
            async Task Change<T>(T row) where T : CreateDeleteFields<int, DateTime>
            {
                var before = row.Id == 0 ? null : AuditChanges.Copy(row);
                await repo.Change(row, tx);
                changes.Add((before, row));
            }
            if (grant.Id < 0 || (remove && grant.Id == 0)) throw new BusinessException("授权编号无效");
            if (member)
            {
                if (grant.Id > 0)
                    await Change(rows.Members.SingleOrDefault(x => x.Id == grant.Id)
                        ?? throw new BusinessException("成员已变更，请刷新后重试"));
                if (remove) return grant.Id;
                if (!rows.Users.Contains(grant.AuthUserId)) throw new BusinessException("请选择已关联该应用的有效用户");
                var start = grant.BegDate?.Date;
                var end = grant.EndDate?.Date;
                if (start > end) throw new BusinessException("开始日期不能晚于结束日期");
                if (rows.Members.Any(m => m.Id != grant.Id && m.AuthUserId == grant.AuthUserId &&
                    !(start > m.EndDate || end < m.BegDate))) throw new BusinessException("授权日期重叠");
                var user = new DataRoleUser { DataRoleId = role, AuthUserId = grant.AuthUserId, BegDate = start, EndDate = end };
                await Change(user);
                return user.Id;
            }
            async Task RemoveRule(int id)
            {
                var previous = rows.Rules.SingleOrDefault(x => x.Id == id)
                    ?? throw new BusinessException("规则已变更，请刷新后重试");
                foreach (var item in rows.Items.Where(x => x.DataRoleRuleId == id)) await Change(item);
                await Change(previous);
            }
            if (remove)
            {
                await RemoveRule(grant.Id);
                return grant.Id;
            }
            var selections = batch ?? [new RuleSelection(grant.DataInfoId, grant.Id)];
            var allowedIds = rows.Resources.Where(x => x.DataType == 2).Select(x => x.Id).ToHashSet();
            if (!Enum.IsDefined(grant.ScopeType) || selections.Any(x => !allowedIds.Contains(x.DataInfoId)))
                throw new BusinessException("请选择本应用的数据资源和有效的数据范围");
            var existing = rows.Rules.Where(x => x.ScopeType == (byte)grant.ScopeType).ToLookup(x => x.DataInfoId);
            foreach (var selection in selections)
            {
                var current = existing[selection.DataInfoId].ToArray();
                if (batch != null && (current.Length > 1 || (current.FirstOrDefault()?.Id ?? 0) != selection.ExpectedRuleId))
                    throw new BusinessException("数据范围已变更，请重新加载后再保存", ApiCodes.Conflict);
                if (batch == null && current.Any(x => x.Id != grant.Id))
                    throw new BusinessException("该资源已有相同范围的规则");
            }
            if (grant.Remark?.Length > 255) throw new BusinessException("备注过长");
            var targets = grant.Targets ?? [];
            var specified = grant.ScopeType is DataScope.Companies or DataScope.Departments or DataScope.Employees;
            if (specified != (targets.Count > 0)) throw new BusinessException("请检查指定范围明细");
            if (specified)
            {
                var org = await organization.Load(tx, ct);
                var allowed = (grant.ScopeType switch
                {
                    DataScope.Companies => org.Companies,
                    DataScope.Departments => Departments(org),
                    _ => Employees(org)
                }).Select(x => x.Value).ToHashSet();
                foreach (var t in targets)
                    if (t == null || !allowed.Remove(t.TargetDataId) || t.IncludeChildren && grant.ScopeType != DataScope.Departments)
                        throw new BusinessException("范围明细无效或重复，仅部门可包含下级");
            }
            var savedId = 0;
            foreach (var selection in selections)
            {
                ct.ThrowIfCancellationRequested();
                if (selection.ExpectedRuleId > 0) await RemoveRule(selection.ExpectedRuleId);
                var rule = new DataRoleRule { DataRoleId = role, DataInfoId = selection.DataInfoId,
                    ScopeType = (byte)grant.ScopeType, IsActived = grant.IsActived, Remark = grant.Remark };
                await Change(rule);
                foreach (var t in targets)
                    await Change(new DataRoleRuleItem { DataRoleRuleId = rule.Id, TargetDataId = t.TargetDataId,
                        IncludeChildren = t.IncludeChildren, IsActived = true });
                savedId = rule.Id;
            }
            ct.ThrowIfCancellationRequested();
            return batch == null ? savedId : selections.Length;
        });
        foreach (var (before, after) in changes) AuditChanges.Record(before, after);
        return result;
    }
}
