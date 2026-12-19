using Mapster;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Ent.Base.Auth;
using LinkWin.Service;

namespace LinkWin.Serv.Base.Auth;

public partial class CrudMenuService
{
    public Task<long> CreateAsync(CrudMenuCreateDto dto)
        => _repo.WithHierarchyAsync(async session =>
        {
            var nodes = session.Items.Select(x => new HierarchyNode(x.Id, x.ParentId, x.AppsId));
            HierarchyRules.ValidateParent(nodes, 0, dto.ParentId, dto.AppsId, true);
            return await session.InsertAsync(dto.Adapt<CrudMenu>());
        });

    public Task UpdateAsync(long id, CrudMenuUpdateDto dto)
        => _repo.WithHierarchyAsync(async session =>
        {
            var current = session.Items.FirstOrDefault(x => x.Id == id)
                ?? throw new BusinessException("记录不存在", ApiCodes.NotFound);
            var nodes = session.Items.Select(x => new HierarchyNode(x.Id, x.ParentId, x.AppsId));
            HierarchyRules.ValidateAppChange(nodes, id, current.AppsId, dto.AppsId);
            HierarchyRules.ValidateParent(nodes, id, dto.ParentId, dto.AppsId, true);
            dto.Adapt(current);
            current.Id = id;
            return await session.UpdateAsync(current);
        });

    public Task DeleteAsync(long id)
        => _repo.WithHierarchyAsync(async session =>
        {
            HierarchyRules.ValidateDelete(session.Items.Select(x => new HierarchyNode(x.Id, x.ParentId, null)), id);
            var current = session.Items.FirstOrDefault(x => x.Id == id);
            return current == null ? 0 : await session.DeleteAsync(current);
        });
}
