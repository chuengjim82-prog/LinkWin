using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Ent.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public static class OrganizationRules
{
    public static void CheckParent(IEnumerable<Department> departments, int id, int parent)
    {
        var nodes = departments.ToDictionary(x => x.Id);
        var seen = new HashSet<int> { id };
        while (parent != 0)
        {
            if (!seen.Add(parent)) throw new BusinessException("上级部门不能是自身或下级部门");
            if (!nodes.TryGetValue(parent, out var node)) throw new BusinessException("上级部门不存在");
            parent = node.ParentId;
        }
    }

    public static bool Includes(DateTime? start, DateTime? end, DateTime day) =>
        (start == null || start.Value.Date <= day.Date) && (end == null || end.Value.Date >= day.Date);

    public static void CheckAssignments(List<DeptEmplCreateDto> items, IEnumerable<Department> departments)
    {
        var ids = new HashSet<int>();
        var valid = departments.Select(d => d.Id).ToHashSet();
        var active = new List<DeptEmplCreateDto>();
        foreach (var item in items)
        {
            if (item == null || !valid.Contains(item.DeptId)) throw new BusinessException("请选择有效部门");
            if (item.Id < 0 || item.Id > 0 && !ids.Add(item.Id)) throw new BusinessException("任职记录重复或无效");
            item.BegDate = item.BegDate?.Date;
            item.EndDate = item.EndDate?.Date;
            if (item.EndDate < item.BegDate) throw new BusinessException("任职结束日期不能早于开始日期");
            if (!item.IsActived) continue;
            foreach (var other in active)
            {
                if (other.EndDate < item.BegDate || item.EndDate < other.BegDate) continue;
                if (other.DeptId == item.DeptId) throw new BusinessException("同一部门的任职日期不能重叠");
                if (item.IsPrimary && other.IsPrimary) throw new BusinessException("同一时间只能有一个主部门");
            }
            active.Add(item);
        }
    }
}
