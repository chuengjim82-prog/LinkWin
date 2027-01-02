using LinkWin.Core.Dtos;
using Mapster;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Ent.Base.Auth;
using LinkWin.Service;
using LinkWin.Service.Localization;

namespace LinkWin.Serv.Base.Auth;

public partial class DataInfoService
{
    public Task<int> CreateAsync(DataInfoCreateDto dto) => WriteAsync(0, dto);
    public Task UpdateAsync(int id, DataInfoUpdateDto dto) => WriteAsync(id, dto, existing: true);
    public Task DeleteAsync(int id) => WriteAsync(id, null, existing: true);

    private async Task<int> WriteAsync(int id, DataInfoCreateDto? dto, bool existing = false)
    {
        var name = dto == null ? null : await DataNameChange.PrepareAsync(texts, dto.Names);
        var result = await texts.InTransactionAsync(async session =>
        {
            var tree = await repo.OpenHierarchyAsync(session.Transaction);
            var nodes = tree.Items.Select(x => new HierarchyNode(x.Id, x.ParentId, x.AppsId)).ToList();
            var row = existing ? tree.Items.FirstOrDefault(x => x.Id == id)
                ?? throw new BusinessException(MessageKeys.RecordNotFound, ApiCodes.NotFound) : new DataInfo();
            if (row.IsSystem) throw new BusinessException("系统预设资源只读");
            if (existing && tree.Items.Any(x => x.Id != id && x.NameLtId == row.NameLtId))
                throw new BusinessException("多个数据资源关联同一名称，请先修复关联");
            var area = await repo.NameAreaAsync(session.Transaction, existing ? row.NameLtId : null);
            if (existing && (dto == null || dto.AppsId != row.AppsId || dto.DataType != row.DataType
                || dto.DataCode.Trim() != row.DataCode) && await repo.IsReferencedAsync(id, session.Transaction))
                throw new BusinessException("资源已被功能或数据角色规则引用，不能删除或更改应用、类型、编码");
            if (dto == null)
            {
                HierarchyRules.ValidateDelete(nodes, id);
                await session.DeleteAsync(row.NameLtId);
                await tree.DeleteAsync(row);
            }
            else
            {
                if (dto.AppsId <= 0 || !await repo.AppExistsAsync(dto.AppsId, session.Transaction))
                    throw new BusinessException(MessageKeys.InvalidApp);
                ValidateResource(tree.Items, nodes, row, dto);
                dto.Adapt(row);
                row.DataCode = dto.DataCode.Trim();
                await name!.SaveRowAsync(session, area, row, row.DataCode, row.SortIndex,
                    () => tree.InsertAsync(row));
                if (existing) await tree.UpdateAsync(row);
            }
            return (tree, row.Id);
        });
        result.tree.FlushAudit();
        return result.Id;
    }
    private static void ValidateResource(IReadOnlyList<DataInfo> items, List<HierarchyNode> nodes,
        DataInfo row, DataInfoCreateDto dto)
    {
        if (dto.DataType is not (1 or 2)) throw new BusinessException("资源类型无效");
        if (string.IsNullOrWhiteSpace(dto.DataCode)) throw new BusinessException("请填写资源编码");
        if (items.Any(x => x.Id != row.Id && x.AppsId == dto.AppsId
            && string.Equals(x.DataCode.Trim(), dto.DataCode.Trim(), StringComparison.OrdinalIgnoreCase)))
            throw new BusinessException("同一应用下资源编码不能重复");
        if (row.Id > 0 && items.Any(x => x.ParentId == row.Id)
            && (dto.AppsId != row.AppsId || dto.DataType != 1))
            throw new BusinessException("已有下级的目录不能更改应用或转为数据资源");
        if (dto.ParentId != 0 && !items.Any(x => x.Id == dto.ParentId && x.AppsId == dto.AppsId && x.DataType == 1))
            throw new BusinessException("上级必须是同一应用下的目录");
        HierarchyRules.ValidateParent(nodes, row.Id, dto.ParentId, dto.AppsId, true);
    }
}
