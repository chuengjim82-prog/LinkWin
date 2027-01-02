using LinkWin.Core.Dtos;
using Mapster;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Ent.Base.Auth;
using LinkWin.Service;
using LinkWin.Service.Localization;

namespace LinkWin.Serv.Base.Auth;

public partial class CrudRoleService
{
    public Task<int> CreateAsync(CrudRoleCreateDto dto) => WriteAsync(0, dto);
    public Task UpdateAsync(int id, CrudRoleUpdateDto dto) => WriteAsync(id, dto, existing: true);
    public Task DeleteAsync(int id) => WriteAsync(id, null, existing: true);

    private async Task<int> WriteAsync(int id, CrudRoleCreateDto? dto, bool existing = false)
    {
        var name = dto == null ? null : await DataNameChange.PrepareAsync(texts, dto.Names);
        var result = await texts.InTransactionAsync(async session =>
        {
            var tree = await repo.OpenHierarchyAsync(session.Transaction);
            var nodes = tree.Items.Select(x => new HierarchyNode(x.Id, x.ParentId, x.AppsId)).ToList();
            var row = existing ? tree.Items.FirstOrDefault(x => x.Id == id)
                ?? throw new BusinessException(MessageKeys.RecordNotFound, ApiCodes.NotFound) : new CrudRole { AppsId = dto!.AppsId };
            await repo.CheckRoleWrite(session.Transaction, new CrudRole
            {
                Id = row.Id, AppsId = row.AppsId, RoleCode = row.RoleCode, IsSystem = row.IsSystem || dto?.IsSystem == true
            }, dto == null ? "delete" : existing ? "edit" : "create");
            if (existing && string.Equals(row.RoleCode, CrudRole.AppAdminCode, StringComparison.OrdinalIgnoreCase))
                throw new BusinessException("应用内置系统管理员角色仅允许调整功能权限");
            if (string.Equals(dto?.RoleCode?.Trim(), CrudRole.AppAdminCode, StringComparison.OrdinalIgnoreCase))
                throw new BusinessException("系统管理员编码由应用自动维护");
            if (existing && tree.Items.Any(x => x.Id != id && x.NameLtId == row.NameLtId))
                throw new BusinessException("多个角色关联同一名称，请先修复关联");
            var area = await repo.NameAreaAsync(session.Transaction, existing ? row.NameLtId : null);
            if (dto == null)
            {
                HierarchyRules.ValidateDelete(nodes, id);
                if (row.IsSystem || await repo.InUse(id, session.Transaction))
                    throw new BusinessException("内置角色或已分配的角色不能删除");
                await session.DeleteAsync(row.NameLtId);
                await tree.DeleteAsync(row);
            }
            else
            {
                if (dto.AppsId <= 0 || !await repo.AppExistsAsync(dto.AppsId, session.Transaction))
                    throw new BusinessException(MessageKeys.InvalidApp);
                if (existing) HierarchyRules.ValidateAppChange(nodes, id, row.AppsId, dto.AppsId);
                HierarchyRules.ValidateParent(nodes, id, dto.ParentId, dto.AppsId, true);
                if (existing && row.AppsId != dto.AppsId) throw new BusinessException("不能变更角色所属应用");
                if (existing && row.IsSystem && (!dto.IsSystem || row.RoleCode != dto.RoleCode.Trim()))
                    throw new BusinessException("内置角色标识和编码不能变更");
                if (string.IsNullOrWhiteSpace(dto.RoleCode) || tree.Items.Any(x => x.Id != id && x.AppsId == dto.AppsId
                    && string.Equals(x.RoleCode, dto.RoleCode.Trim(), StringComparison.OrdinalIgnoreCase)))
                    throw new BusinessException("角色编码不能为空或重复");
                dto.Adapt(row);
                row.RoleCode = dto.RoleCode.Trim();
                await name!.SaveRowAsync(session, area, row, row.RoleCode, row.SortIndex,
                    () => tree.InsertAsync(row));
                if (existing) await tree.UpdateAsync(row);
            }
            return (tree, row.Id);
        });
        result.tree.FlushAudit();
        return result.Id;
    }
}
