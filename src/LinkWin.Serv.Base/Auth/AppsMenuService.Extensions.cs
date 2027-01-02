using LinkWin.Core.Dtos;
using Mapster;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Ent.Base.Auth;
using LinkWin.Service;
using LinkWin.Service.Localization;

namespace LinkWin.Serv.Base.Auth;

public partial class AppsMenuService
{
    public Task<int> CreateAsync(AppsMenuCreateDto dto) => WriteAsync(0, dto);
    public Task UpdateAsync(int id, AppsMenuUpdateDto dto) => WriteAsync(id, dto, existing: true);
    public Task DeleteAsync(int id) => WriteAsync(id, null, existing: true);

    private async Task<int> WriteAsync(int id, AppsMenuCreateDto? dto, bool existing = false)
    {
        var name = dto == null ? null : await DataNameChange.PrepareAsync(texts, dto.Names);
        var result = await texts.InTransactionAsync(async session =>
        {
            var tree = await repo.OpenHierarchyAsync(session.Transaction);
            var nodes = tree.Items.Select(x => new HierarchyNode(x.Id, x.ParentId, x.AppsId)).ToList();
            var row = existing ? tree.Items.FirstOrDefault(x => x.Id == id)
                ?? throw new BusinessException(MessageKeys.RecordNotFound, ApiCodes.NotFound) : new AppsMenu();
            if (existing && tree.Items.Any(x => x.Id != id && x.NameLtId == row.NameLtId))
                throw new BusinessException("多个菜单关联同一名称，请先修复关联");
            var area = await repo.NameAreaAsync(session.Transaction, existing ? row.NameLtId : null);
            if (dto == null)
            {
                HierarchyRules.ValidateDelete(nodes, id);
                await session.DeleteAsync(row.NameLtId);
                await tree.DeleteAsync(row);
            }
            else
            {
                if (existing) HierarchyRules.ValidateAppChange(nodes, id, row.AppsId, dto.AppsId);
                HierarchyRules.ValidateParent(nodes, id, dto.ParentId, dto.AppsId, true);
                if (dto.CrudInfoId is int function && function != 0 &&
                    !await repo.ValidFunction(dto.AppsId, function, session.Transaction))
                    throw new BusinessException("菜单关联功能必须属于当前应用");
                // 兼容未传展开状态的旧版管理端，避免编辑其他字段时清空配置。
                dto.IsExpand ??= row.IsExpand;
                dto.Adapt(row);
                row.NameLtCn = name!.Chinese;
                if (!existing)
                {
                    row.NameLtId = await name!.ReserveAsync(session, area, row.MenuCode, row.SortIndex);
                    await tree.InsertAsync(row);
                }
                await name!.SaveAsync(session, area, row.Id, row.NameLtId, row.MenuCode, row.SortIndex);
                if (existing) await tree.UpdateAsync(row);
            }
            return (tree, row.Id);
        });
        result.tree.FlushAudit();
        return result.Id;
    }
}
