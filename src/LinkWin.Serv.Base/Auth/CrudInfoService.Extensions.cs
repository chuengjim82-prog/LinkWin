using LinkWin.Core.Dtos;
using Mapster;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Ent.Base.Auth;
using LinkWin.Service;
using LinkWin.Service.Localization;

namespace LinkWin.Serv.Base.Auth;

public partial class CrudInfoService
{
    public Task<int> CreateAsync(CrudInfoCreateDto dto) => WriteAsync(0, dto);
    public Task UpdateAsync(int id, CrudInfoUpdateDto dto) => WriteAsync(id, dto, existing: true);
    public Task DeleteAsync(int id) => WriteAsync(id, null, existing: true);

    private async Task<int> WriteAsync(int id, CrudInfoCreateDto? dto, bool existing = false)
    {
        var name = dto == null ? null : await DataNameChange.PrepareAsync(texts, dto.Names);
        var result = await texts.InTransactionAsync(async session =>
        {
            var tree = await repo.OpenHierarchyAsync(session.Transaction);
            var nodes = tree.Items.Select(x => new HierarchyNode(x.Id, x.ParentId, x.AppsId)).ToList();
            var row = existing ? tree.Items.FirstOrDefault(x => x.Id == id)
                ?? throw new BusinessException(MessageKeys.RecordNotFound, ApiCodes.NotFound) : new CrudInfo();
            if (existing && tree.Items.Any(x => x.Id != id && x.NameLtId == row.NameLtId))
                throw new BusinessException("多个功能关联同一名称，请先修复关联");
            var area = await repo.NameAreaAsync(session.Transaction, existing ? row.NameLtId : null);
            if (dto == null)
            {
                HierarchyRules.ValidateDelete(nodes, id);
                if (await repo.InUse(id, session.Transaction)) throw new BusinessException("请先解除菜单、接口和角色授权关联");
                await session.DeleteAsync(row.NameLtId);
                await tree.DeleteAsync(row);
            }
            else
            {
                if (dto.AppsId <= 0 || !await repo.AppExistsAsync(dto.AppsId, session.Transaction))
                    throw new BusinessException(MessageKeys.InvalidApp);
                if (existing && row.AppsId != dto.AppsId) throw new BusinessException("不能变更功能所属应用");
                if (string.IsNullOrWhiteSpace(dto.CrudCode) || tree.Items.Any(x => x.Id != id && x.AppsId == dto.AppsId
                    && string.Equals(x.CrudCode, dto.CrudCode.Trim(), StringComparison.OrdinalIgnoreCase)))
                    throw new BusinessException("功能编码不能为空或重复");
                HierarchyRules.ValidateParent(nodes, id, dto.ParentId, dto.AppsId, true);
                await ApplyChangesAsync(dto, row, data => repo.ValidData(dto.AppsId, data, session.Transaction));
                await name!.SaveRowAsync(session, area, row, row.CrudCode, row.SortIndex,
                    () => tree.InsertAsync(row));
                if (existing) await tree.UpdateAsync(row);
            }
            return (tree, row.Id);
        });
        result.tree.FlushAudit();
        return result.Id;
    }

    internal static async Task ApplyChangesAsync(CrudInfoCreateDto dto, CrudInfo row, Func<int, Task<bool>> validData)
    {
        // Mapster 会把未传的可空编号映射为 0，映射前先确定要保留或更新的关联。
        var data = dto.DataInfoId ?? row.DataInfoId;
        if (data != 0 && !await validData(data))
            throw new BusinessException("请选择同一应用下的有效数据资源");
        if (dto.CrudType is not (1 or 2 or 3)) throw new BusinessException("请选择菜单、页面或操作");
        dto.Adapt(row);
        row.DataInfoId = data;
        row.CrudCode = dto.CrudCode.Trim();
    }
}
