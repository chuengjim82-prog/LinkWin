# 多语言接入

[开发规范总览](README.md)

**中文原文始终保存在 `DefaultVal`。系统默认显示语言由 `IsDefault` 决定，用户可以通过 `Language` 覆盖这个偏好。** 切换显示语言不会重写业务数据。

## 资源归属

| 内容 | 归属 | 定位方式 | 维护入口 |
| --- | --- | --- | --- |
| “保存”“取消”等公共文案 | 前端，类型 1 | `Common.Button` 等模块和文本编码 | 语言维护 |
| “附件编码”“附件名称”等字段标签 | 前端，类型 1 | `Page.Serv5Attn` 下的 `attnType`、`names` | 语言维护 |
| 服务端提示、校验消息 | 后台，类型 2 | 应用、模块编码和文本编码 | 语言维护，调用方需接入 |
| “提单B/L”等业务记录名称 | 数据，类型 3 | 业务行的 `NameLtId` | 业务表单创建和删除，语言维护可修订已有文本 |
| `BL`、菜单编码、权限标识、原始文件名、历史快照 | 业务字段 | 按原值匹配或追溯 | 保留原值，需要时另算显示名称 |

## 前端显示

- 通用文字从 `@shared/i18n/useLanguage` 获取，优先复用已有键，新增公共键提供中文、英文、阿拉伯文回退。多语言业务字段复用 MultiLangInput 和 MultiLangText，保留其他语言的值。布局优先使用逻辑方向属性，检查长文案和从右向左布局。

## 业务名称与提示

- 业务名称使用独立数据模块，修改业务编码时保留原有语言关联。随业务记录在事务内维护原文与译文，批量查询使用文本 ID，删除前检查引用。
- 业务视图提供名称关联 ID 和同前缀中文副本。只需显示名称时使用 ILanguageResourceService.ResolveDisplayNamesAsync，中文优先读取 NameLtCn，空白或同 ID 副本冲突时批量回查。需要完整译文时使用 DataNames.ResolveAsync 或 ILanguageResourceService.GetListAsync 批量解析，按当前语言、系统默认语言、中文原文回退。整条名称关联缺失时按业务约定显示编码。
- 多语言关键字过滤必须早于计数和分页。Bzss 仓储复用 DataNameStore.Bzss.Matches()，使用绑定参数。禁止取一页后再按译文过滤。
- NameLtCn 由后端从规范化的中文原文赋值，禁止作为可写 DTO 字段。数据模块的语言维护页只读中文，后端同时拦截修改原文。改名请走所属业务入口。
- 标准名称接口提供 nameLtId、names 和 displayName。单据匹配需要的 NameCn、NameEn、NameLc 等别名由服务层从对应语言值生成，缺失时留空。独立登记值与历史快照保持原语义。
- 后台消息按应用、模块和文本编码读取。新增消息同时检查调用方接入及缺少译文时的回退。页面标签、业务名称和服务端消息分别维护。

## 新模块接入清单

- [ ] 区分页面固定文案、业务名称、登记原值和历史快照。确定共用范围、应用归属和模块类型。
- [ ] 页面优先复用公共键，新增 `Page.*` 文案时同步中英阿回退文案，保持各语言占位符一致。
- [ ] 业务名称增加 `NameLtId`，建立独立数据模块。迁移前核对中文来源、缺失译文、重复关联和字段长度。
- [ ] 准备可重复执行的迁移脚本。核对记录数、原文、译文覆盖率及关联归属，重复执行不得新增重复项或覆盖人工维护值。
- [ ] 同步更新实体、DTO、校验、查询、保存、删除和相关视图。检查下拉框、搜索、导出及订单引用。
- [ ] 验证中文、英文、阿语、跟随系统、缺失译文、阿语布局、移动端、并发保存和失败回滚。旧列清理单独安排。

数据结构、查找顺序和事务边界见[多语言设计](../doc/md/LanguageDesign.md)。部署与录入步骤见[语言维护](../doc/md/LanguageAdmin.md)。

## 后台异常和校验

- 公共异常使用 `throw new BusinessException(MessageKeys.RecordNotFound, ApiCodes.NotFound);`，动态长度使用 `MessageKeys.MaxLength(limit)`。代码保留中文原文，统一在响应边界解析后台译文。不得将异常堆栈和数据库错误作为译文参数。
- 新增公共提示时同步更新 [MessageKeys](../src/LinkWin.Core/Dtos/MessageKeys.cs) 和 [BackendMessages.sql](../doc/sql/BackendMessages.sql)。公共校验优先使用 FluentValidation 默认规则，专用规则可通过 `.WithMessage(MessageKeys.ChineseName.Chinese).WithState(_ => MessageKeys.ChineseName)` 指定资源。
- 迁移业务提示前检查前端是否用中文消息判断分支。前端应依赖稳定的错误码或结构化字段。

## 缓存版本

语言四表的 CacheVersion 是数据库自动生成的 rowversion，不允许手动赋值。业务名称按 LangItemId 批量读取，页面资源按模块读取。新增写入路径在事务成功提交后通知缓存重新核对版本，禁止在事务内刷新共享缓存。详见[缓存部署及刷新](../doc/md/LanguageAdmin.md#缓存部署及刷新)。
