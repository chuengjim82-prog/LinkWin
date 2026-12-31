using FreeSql;
using LinkWin.Dtos.Base.Auth;
using LinkWin.Ent.Base.Auth;
using LinkWin.Repository;
using LinkWin.Service;

namespace LinkWin.Api.Base.Infrastructure;

/// <summary>
/// 开发库为空时写入管理员和侧边栏菜单。菜单路径与 CodeGen 的 CRUD 路由一致。
/// </summary>
public sealed class DevDataSeeder(LinkWin.Serv.Base.Auth.IAppsMenuService menus)
{
    public static async Task SeedAsync(IServiceProvider services)
    {
        var seeder = new DevDataSeeder(services.GetRequiredService<LinkWin.Serv.Base.Auth.IAppsMenuService>());
        await seeder.SeedCoreAsync(services.GetRequiredKeyedService<IFreeSql>(DbKeys.Base));
    }

    private async Task SeedCoreAsync(IFreeSql fsql)
    {

        if (!await fsql.Select<User>().AnyAsync())
        {
            var (hash, salt) = PasswordHelper.Hash("Admin@123");
            await fsql.Insert(new User
            {
                UserName = "admin",
                NickName = "管理员",
                Password = hash,
                PwdSalt = salt,
                AvatarId = 0,
                Phone = "",
                Email = "admin@linkwin.local",
                IsAdmin = true,
                IsActived = true,
                IsDeleted = false,
                CreatorId = 0,
                CreatorNic = "seed",
                CreateTime = DateTime.Now
            }).ExecuteAffrowsAsync();
        }

        var baseAppId = await BaseAppIdAsync(fsql);
        if (!await fsql.Select<AppsMenu>().AnyAsync())
            await SeedMenusAsync(fsql, baseAppId);

        await EnsureCountryMenuAsync(fsql, baseAppId);
        await EnsureCityAndCurrencyMenusAsync(fsql, baseAppId);
        await EnsureServKindMenuAsync(fsql, baseAppId);
        await EnsureCustomerMenuAsync(fsql, baseAppId);
        await EnsureSupplierMenuAsync(fsql, baseAppId);
        await EnsureFileMenusAsync(fsql, baseAppId);
        await EnsureBzssBaseMenusAsync(fsql);
        await EnsureBzssServMenusAsync(fsql);
        await EnsureBzssCustomerMenusAsync(fsql);
        await EnsureBzssSupplierMenusAsync(fsql);
    }

    private async Task<int?> BaseAppIdAsync(IFreeSql fsql)
    {
        var app = await fsql.Select<AppsInfo>()
            .Where(x => !x.IsDeleted && x.AppsCode == "BASE")
            .ToOneAsync();
        return app?.Id;
    }

    private async Task SeedMenusAsync(IFreeSql fsql, int? appsId)
    {
        var authId = await AddAsync(fsql, appsId, 0, "auth", "权限", AppsMenuType.Directory, "Lock", null, 10);
        var bassId = await AddAsync(fsql, appsId, 0, "bass", "基础资料", AppsMenuType.Directory, "Briefcase", null, 20);

        var auth = new (string Code, string Name, string Icon, string Path)[]
        {
            ("auth.users", "用户", "User", "/auth/user"),
            ("auth.apps-infos", "应用", "Grid", "/auth/apps-info"),
            ("auth.apps-users", "应用用户", "Connection", "/auth/app-access"),
            ("auth.crud-infos", "功能", "List", "/auth/crud-info"),
            ("auth.apps-menus", "菜单", "Menu", "/auth/apps-menu"),
            ("auth.crud-roles", "功能角色", "Key", "/auth/crud-role"),
        };
        for (var i = 0; i < auth.Length; i++)
            await AddAsync(fsql, appsId, authId, auth[i].Code, auth[i].Name, AppsMenuType.Menu, auth[i].Icon, auth[i].Path, (i + 1) * 10);

        await AddAsync(fsql, appsId, bassId, "bass.companies", "公司主体", AppsMenuType.Menu, "Suitcase", "/basc/company", 10);
        await AddAsync(fsql, appsId, bassId, "bass.countries", "国家信息", AppsMenuType.Menu, "GlobalOutlined", "/basc/country", 20);
        await AddAsync(fsql, appsId, bassId, "bass.cities", "城市信息", AppsMenuType.Menu, "CompassOutlined", "/basc/city", 25);
        await AddAsync(fsql, appsId, bassId, "bass.currencies", "币种列表", AppsMenuType.Menu, "DollarOutlined", "/basc/currency", 30);
        await AddAsync(fsql, appsId, bassId, "bass.customers", "客户信息", AppsMenuType.Menu, "TeamOutlined", "/base/customer", 40);
        await AddAsync(fsql, appsId, bassId, "bass.cs-receivers", "客户收货地址", AppsMenuType.Menu, "EnvironmentOutlined", "/base/cs-receiver", 50);
        await AddAsync(fsql, appsId, bassId, "bass.suppliers", "供应商信息", AppsMenuType.Menu, "ShopOutlined", "/base/supplier", 60);
        var servId = await AddAsync(fsql, appsId, 0, "serv", "产品服务", AppsMenuType.Directory, "AppstoreOutlined", null, 40);
        await AddAsync(fsql, appsId, servId, "bass.serv-kinds", "产品服务信息", AppsMenuType.Menu, "TagsOutlined", "/base/serv-kind", 10);
        await AddAsync(fsql, appsId, servId, "bass.serv-attns", "产品服务附件", AppsMenuType.Menu, "PaperClipOutlined", "/base/serv4-item-attn", 20);
        await AddAsync(fsql, appsId, servId, "bass.fee-items", "费用项目", AppsMenuType.Menu, "AccountBookOutlined", "/base/fee-item", 30);
        await AddAsync(fsql, appsId, servId, "bass.serv-costs", "产品服务费用", AppsMenuType.Menu, "PayCircleOutlined", "/base/serv4-item-cost", 40);
    }

    private async Task EnsureCountryMenuAsync(IFreeSql fsql, int? appsId)
    {
        var parent = await fsql.Select<AppsMenu>()
            .Where(x => !x.IsDeleted && x.MenuCode == "bass")
            .ToOneAsync();
        if (parent == null)
        {
            parent = await fsql.Select<AppsMenu>()
                .Where(x => !x.IsDeleted && x.AppsId == appsId && x.MenuCode == "bass" && x.MenuType == AppsMenuType.Directory.ToCode())
                .ToOneAsync();
        }
        var bassId = parent?.Id ?? await AddAsync(fsql, appsId, 0, "bass", "基础资料", AppsMenuType.Directory, "Briefcase", null, 20);
        await EnsureMenuAsync(fsql, appsId, bassId, "bass.countries", "国家信息", "GlobalOutlined", "/basc/country", 20);
    }

    private async Task EnsureCityAndCurrencyMenusAsync(IFreeSql fsql, int? appsId)
    {
        var parent = await fsql.Select<AppsMenu>()
            .Where(x => !x.IsDeleted && x.MenuCode == "bass")
            .ToOneAsync();
        if (parent == null)
        {
            parent = await fsql.Select<AppsMenu>()
                .Where(x => !x.IsDeleted && x.AppsId == appsId && x.MenuCode == "bass" && x.MenuType == AppsMenuType.Directory.ToCode())
                .ToOneAsync();
        }
        var bassId = parent?.Id ?? await AddAsync(fsql, appsId, 0, "bass", "基础资料", AppsMenuType.Directory, "Briefcase", null, 20);
        await EnsureMenuAsync(fsql, appsId, bassId, "bass.cities", "城市信息", "CompassOutlined", "/basc/city", 25);
        await EnsureMenuAsync(fsql, appsId, bassId, "bass.currencies", "币种列表", "DollarOutlined", "/basc/currency", 30);
    }

    private async Task EnsureServKindMenuAsync(IFreeSql fsql, int? appsId)
    {
        var parent = await fsql.Select<AppsMenu>()
            .Where(x => !x.IsDeleted && x.MenuCode == "serv")
            .ToOneAsync();
        var parentId = parent?.Id ?? await AddAsync(fsql, appsId, 0, "serv", "产品服务", AppsMenuType.Directory, "AppstoreOutlined", null, 40);
        await EnsureMenuAsync(fsql, appsId, parentId, "bass.serv-kinds", "产品服务信息", "TagsOutlined", "/base/serv-kind", 10);
        await EnsureMenuAsync(fsql, appsId, parentId, "bass.serv-attns", "产品服务附件", "PaperClipOutlined", "/base/serv4-item-attn", 20);
        await EnsureMenuAsync(fsql, appsId, parentId, "bass.fee-items", "费用项目", "AccountBookOutlined", "/base/fee-item", 30);
        await EnsureMenuAsync(fsql, appsId, parentId, "bass.serv-costs", "产品服务费用", "PayCircleOutlined", "/base/serv4-item-cost", 40);
        await fsql.Update<AppsMenu>()
            .Set(x => x.ParentId, parentId)
            .Where(x => !x.IsDeleted && x.MenuCode == "bass.serv-kinds")
            .ExecuteAffrowsAsync();
    }

    private async Task EnsureCustomerMenuAsync(IFreeSql fsql, int? appsId)
    {
        var parent = await fsql.Select<AppsMenu>()
            .Where(x => !x.IsDeleted && x.MenuCode == "bass")
            .ToOneAsync();
        if (parent == null)
        {
            parent = await fsql.Select<AppsMenu>()
                .Where(x => !x.IsDeleted && x.AppsId == appsId && x.MenuCode == "bass" && x.MenuType == AppsMenuType.Directory.ToCode())
                .ToOneAsync();
        }
        var bassId = parent?.Id ?? await AddAsync(fsql, appsId, 0, "bass", "基础资料", AppsMenuType.Directory, "Briefcase", null, 20);
        await EnsureMenuAsync(fsql, appsId, bassId, "bass.customers", "客户信息", "TeamOutlined", "/base/customer", 40);
        await EnsureMenuAsync(fsql, appsId, bassId, "bass.cs-receivers", "客户收货地址", "EnvironmentOutlined", "/base/cs-receiver", 50);
    }

    private async Task EnsureBzssCustomerMenusAsync(IFreeSql fsql)
    {
        var app = await fsql.Select<AppsInfo>()
            .Where(x => !x.IsDeleted && x.AppsCode == "BZSS")
            .ToOneAsync();
        if (app == null) return;

        var parent = await fsql.Select<AppsMenu>()
            .Where(x => !x.IsDeleted && x.AppsId == app.Id && x.MenuCode == "bzss.customers")
            .ToOneAsync();
        var parentId = parent?.Id ?? await AddAsync(
            fsql, app.Id, 0, "bzss.customers", "客户管理", AppsMenuType.Directory, "TeamOutlined", null, 15);
        await EnsureMenuAsync(fsql, app.Id, parentId, "bzss.customers.info", "客户信息", "TeamOutlined", "/base/customer", 10);
        await EnsureMenuAsync(fsql, app.Id, parentId, "bzss.customers.receivers", "客户收货地址", "EnvironmentOutlined", "/base/cs-receiver", 20);
        await EnsureMenuAsync(fsql, app.Id, parentId, "bzss.customers.bj-tpls", "销售报价模板", "FileTextOutlined", "/finsxs/bj-tpl-info", 30);
        await EnsureMenuAsync(fsql, app.Id, parentId, "bzss.customers.bj-quotes", "销售报价管理", "FileDoneOutlined", "/finsxs/bj-info", 40);
        await EnsureMenuAsync(fsql, app.Id, parentId, "bzss.customers.consignees", "提单收件人", "IdcardOutlined", "/base/consignee", 50);
        await EnsureMenuAsync(fsql, app.Id, parentId, "bzss.customers.consignee-nos", "清关授权码", "SafetyCertificateOutlined", "/base/consignee-no", 60);
    }

    private async Task EnsureSupplierMenuAsync(IFreeSql fsql, int? appsId)
    {
        var parent = await fsql.Select<AppsMenu>()
            .Where(x => !x.IsDeleted && x.MenuCode == "bass")
            .ToOneAsync();
        if (parent == null)
        {
            parent = await fsql.Select<AppsMenu>()
                .Where(x => !x.IsDeleted && x.AppsId == appsId && x.MenuCode == "bass" && x.MenuType == AppsMenuType.Directory.ToCode())
                .ToOneAsync();
        }
        var bassId = parent?.Id ?? await AddAsync(fsql, appsId, 0, "bass", "基础资料", AppsMenuType.Directory, "Briefcase", null, 20);
        await EnsureMenuAsync(fsql, appsId, bassId, "bass.suppliers", "供应商信息", "ShopOutlined", "/base/supplier", 60);
    }

    private async Task EnsureBzssSupplierMenusAsync(IFreeSql fsql)
    {
        var app = await fsql.Select<AppsInfo>()
            .Where(x => !x.IsDeleted && x.AppsCode == "BZSS")
            .ToOneAsync();
        if (app == null) return;

        var parent = await fsql.Select<AppsMenu>()
            .Where(x => !x.IsDeleted && x.AppsId == app.Id && x.MenuCode == "bzss.suppliers")
            .ToOneAsync();
        var parentId = parent?.Id ?? await AddAsync(
            fsql, app.Id, 0, "bzss.suppliers", "供应商管理", AppsMenuType.Directory, "ShopOutlined", null, 18);
        await EnsureMenuAsync(fsql, app.Id, parentId, "bzss.suppliers.info", "供应商信息", "ShopOutlined", "/base/supplier", 10);
        await EnsureMenuAsync(fsql, app.Id, parentId, "bzss.suppliers.cg-bj-tpls", "采购报价模板", "FileTextOutlined", "/finscg/bj-tpl-info", 20);
        await EnsureMenuAsync(fsql, app.Id, parentId, "bzss.suppliers.cg-bj-quotes", "采购报价管理", "FileDoneOutlined", "/finscg/bj-info", 30);
    }

    private async Task EnsureBzssBaseMenusAsync(IFreeSql fsql)
    {
        var app = await fsql.Select<AppsInfo>()
            .Where(x => !x.IsDeleted && x.AppsCode == "BZSS")
            .ToOneAsync();
        if (app == null) return;

        var parent = await fsql.Select<AppsMenu>()
            .Where(x => !x.IsDeleted && x.AppsId == app.Id && x.MenuCode == "bzss.base")
            .ToOneAsync();
        var parentId = parent?.Id ?? await AddAsync(
            fsql, app.Id, 0, "bzss.base", "基础资料", AppsMenuType.Directory, "Briefcase", null, 10);
        await EnsureMenuAsync(fsql, app.Id, parentId, "bzss.companies", "公司主体", "BankOutlined", "/basc/company", 20);
        await EnsureMenuAsync(fsql, app.Id, parentId, "bzss.countries", "国家信息", "GlobalOutlined", "/basc/country", 30);
        await EnsureMenuAsync(fsql, app.Id, parentId, "bzss.cities", "城市信息", "CompassOutlined", "/basc/city", 35);
        await EnsureMenuAsync(fsql, app.Id, parentId, "bzss.currencies", "币种列表", "DollarOutlined", "/basc/currency", 10);
    }

    private async Task EnsureBzssServMenusAsync(IFreeSql fsql)
    {
        var app = await fsql.Select<AppsInfo>()
            .Where(x => !x.IsDeleted && x.AppsCode == "BZSS")
            .ToOneAsync();
        if (app == null) return;

        var parent = await fsql.Select<AppsMenu>()
            .Where(x => !x.IsDeleted && x.AppsId == app.Id && x.MenuCode == "bzss.serv")
            .ToOneAsync();
        var parentId = parent?.Id ?? await AddAsync(
            fsql, app.Id, 0, "bzss.serv", "产品服务", AppsMenuType.Directory, "AppstoreOutlined", null, 6);
        await EnsureMenuAsync(fsql, app.Id, parentId, "bzss.serv-kinds", "业务服务定义", "TagsOutlined", "/base/services", 10);
        await EnsureMenuAsync(fsql, app.Id, parentId, "bzss.serv-attns", "产品服务附件", "PaperClipOutlined", "/base/serv4-item-attn", 20);
        await EnsureMenuAsync(fsql, app.Id, parentId, "bzss.fee-items", "收支项目", "AccountBookOutlined", "/finis/fee-item", 30);
        await EnsureMenuAsync(fsql, app.Id, parentId, "bzss.serv-costs", "产品服务费用", "PayCircleOutlined", "/base/serv4-item-cost", 40);
        await EnsureMenuAsync(fsql, app.Id, parentId, "bzss.serv5-attns", "业务附件定义", "PaperClipOutlined", "/base/serv5-attn", 44);
        await EnsureMenuAsync(fsql, app.Id, parentId, "bzss.serv6-statuses", "业务状态定义", "CheckCircleOutlined", "/base/serv6-status", 45);
        await EnsureMenuAsync(fsql, app.Id, parentId, "bzss.fee-item-x", "业务收支定义", "AccountBookOutlined", "/finis/fee-item-x", 60);
        await fsql.Update<AppsMenu>()
            .Set(x => x.ParentId, parentId)
            .Where(x => !x.IsDeleted && x.AppsId == app.Id && x.MenuCode == "bzss.serv-kinds")
            .ExecuteAffrowsAsync();
    }

    private async Task EnsureFileMenusAsync(IFreeSql fsql, int? appsId)
    {
        var parent = await fsql.Select<AppsMenu>()
            .Where(x => !x.IsDeleted && x.MenuCode == "file")
            .ToOneAsync();
        var fileId = parent?.Id ?? await AddAsync(fsql, appsId, 0, "file", "文件服务", AppsMenuType.Directory, "FolderOutlined", null, 30);
        await EnsureMenuAsync(fsql, appsId, fileId, "file.buckets", "存储桶", "CloudServerOutlined", "/file/bucket", 10);
        await EnsureMenuAsync(fsql, appsId, fileId, "file.areas", "文件夹", "FolderOpenOutlined", "/file/area", 15);
        await EnsureMenuAsync(fsql, appsId, fileId, "file.files", "文件列表", "FileOutlined", "/file/file", 20);
    }

    private async Task EnsureMenuAsync(
        IFreeSql fsql, int? appsId, int parentId, string code, string name, string icon, string route, int sort)
    {
        var existing = await fsql.Select<AppsMenu>()
            .Where(x => !x.IsDeleted && x.MenuCode == code)
            .ToOneAsync();
        if (existing == null)
        {
            await AddAsync(fsql, appsId, parentId, code, name, AppsMenuType.Menu, icon, route, sort);
            return;
        }
        // 保留已维护的菜单名称和译文。
    }

    private async Task<int> AddAsync(
        IFreeSql fsql, int? appsId, int parentId, string code, string name, AppsMenuType type, string icon, string? route, int sort)
    {
        return await menus.CreateAsync(new AppsMenuCreateDto
        {
            AppsId = appsId,
            ParentId = parentId,
            MenuCode = code,
            Names = code switch
            {
                "bzss.serv-kinds" => new() { ["zh"] = name, ["en"] = "Business Service Definitions", ["ar"] = "تعريفات خدمات الأعمال" },
                "bzss.serv5-attns" => new() { ["zh"] = name, ["en"] = "Business attachment definitions", ["ar"] = "تعريفات مرفقات الأعمال" },
                "bzss.fee-items" => new() { ["zh"] = name, ["en"] = "Income and Expense Items", ["ar"] = "بنود الإيرادات والمصروفات" },
                "bzss.fee-item-x" => new() { ["zh"] = name, ["en"] = "Business Income and Expense Definitions", ["ar"] = "تعريفات الإيرادات والمصروفات التشغيلية" },
                _ => new() { ["zh"] = name }
            },
            MenuType = type.ToCode(),
            IconName = icon,
            RoutePath = route,
            SortIndex = sort,
            IsHided = false,
            AllowAny = true
        });
    }
}
