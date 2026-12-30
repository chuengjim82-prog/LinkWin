using System.Data.Common;
using FreeSql;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;

namespace LinkWin.Repo.Bzss.Base;

internal static class ServiceTemplateScope
{
    internal static async Task RequireStatusAsync(IFreeSql fsql, int kindId, int serviceId, int? servStatusId,
        DbTransaction tx, int? typeId = null)
    {
        if (servStatusId is not int id) return;
        var status = fsql.Select<Serv6Status>().WithTransaction(tx)
            .Where(x => x.Id == id && !x.IsDeleted && x.IsActived && x.StatusLevel == 2
                && (x.ServKindId == 0 || x.ServKindId == kindId)
                && (x.ServItemId == 0 || x.ServItemId == serviceId)).ForUpdate();
        if (typeId is int type)
            status = status.Where(x => !x.IsFinished && (x.ServTypeId == 0 || x.ServTypeId == type));
        if (id <= 0 || await status.FirstAsync(x => x.Id) != id)
            throw new BusinessException("请选择当前业务类型和基础服务下已启用的二级业务状态");
    }

    internal static async Task RequireServiceAsync(IFreeSql fsql, int kindId, int serviceId, DbTransaction tx)
    {
        // 保存前锁定服务，通用模板没有服务行，改为锁定所属业务类型。
        var kinds = fsql.Select<Serv1Kind>().WithTransaction(tx).Where(x => x.Id == kindId && !x.IsDeleted);
        if (serviceId == 0) kinds = kinds.ForUpdate();
        if (kindId <= 0 || await kinds.FirstAsync(x => x.Id) != kindId)
            throw new BusinessException("业务类型不存在");
        if (serviceId != 0)
        {
            var services = fsql.Select<Serv4Item>().WithTransaction(tx)
                .Where(x => x.Id == serviceId && x.ServKindId == kindId && !x.IsDeleted);
            services = services.ForUpdate();
            if (serviceId < 0 || await services.FirstAsync(x => x.Id) != serviceId)
                throw new BusinessException("基础服务不存在或业务类型已变更");
        }
    }
}
