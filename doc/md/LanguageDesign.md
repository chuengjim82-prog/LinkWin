# LinkWin 多语言设计总览

本文说明 Base 和 Bzss 如何共用语言资源。各模块的初始化脚本、部署顺序和后台操作见 [多语言管理与用户语言](LanguageAdmin.md)。

**中文原文始终保存在 `DefaultVal`。系统默认显示语言由 `IsDefault` 决定，用户可以通过 `Language` 覆盖这个偏好。** 切换显示语言不会重写业务数据。

## 1. 先判断需要翻译的内容

按[多语言规范中的资源归属](../../rule/Language.md#资源归属)区分固定文案、服务端消息、业务名称和保留原值的字段。

例如，修改“附件名称”四个字会影响页面标签。修改“提单B/L”的英文译文只影响引用该名称的记录。两者使用不同的模块和读写路径。

## 2. 数据结构

四张语言表统一位于 `LinkWinBase`。业务记录可以位于 Base 或 Bzss 库。图中的连线表示逻辑引用，跨库关联由代码维护。

```mermaid
erDiagram
    tb_Basc_Language o|--o{ tb_Auth_User : "Language 可空"
    tb_Basc_Language ||--o{ tb_Basc_LangText : LanguageId
    tb_Basc_LangArea o|--o{ tb_Basc_LangArea : ParentId
    tb_Basc_LangArea ||--o{ tb_Basc_LangItem : AreaId
    tb_Basc_LangItem ||--o{ tb_Basc_LangText : LangItemId
    tb_Basc_LangItem o|--o{ BusinessRow : NameLtId
```

| 表 | 关键字段 | 含义 |
| --- | --- | --- |
| `tb_Basc_Language` | `Id`、`LangCode`、`LngNameCn`、`LngNameNl` | 语言主键、编码、中文名称和语言本名 |
| 同上 | `IsDefault`、`IsFromRtl`、`IsActived` | 系统默认、从右向左显示、启用状态 |
| `tb_Basc_LangArea` | `AppsId`、`ParentId`、`AreaType`、`AreaCode`、`AreaName` | 应用归属、模块树、类型、稳定编码和管理名称 |
| `tb_Basc_LangItem` | `AreaId`、`TextCode`、`TextName`、`DefaultVal` | 所属模块、稳定文本编码、管理识别名和中文原文 |
| `tb_Basc_LangText` | `LangItemId`、`LanguageId`、`LangTextVal` | 一条文本在一种非中文语言下的译文 |

- `tb_Auth_User.Language` 引用语言表的 `Id`，空值表示跟随系统。语言 ID 从接口获取，不能假定阿语一定是 3。
- `NameLtId` 引用 `tb_Basc_LangItem.Id`。业务表中该字段是否允许为空以实际表结构为准。新接入的有效记录应完成关联。
- `NameLtCn` 是 `DefaultVal` 的中文副本，便于查询、排查和中文报表。业务写入在同一事务内同步两者，管理端的数据模块只允许通过业务入口改中文。参见[迁移与核对](LanguageAdmin.md#中文名称副本)。
- 仅返回显示名称的查询传入名称 ID 和中文副本。当前语言为 zh 时，ResolveDisplayNamesAsync 直接使用非空副本，缺失或同一 ID 副本冲突时批量读取公共资源。其他语言仍按当前语言、默认语言、中文原文回退。编辑、多语言并排展示及提单识别别名保留完整译文字典。
- 中文使用 `zh`，直接读取 `DefaultVal`，不在译文明细重复保存。当前设计不需要 `SourceLanguageId`。
- `AppsId = 0` 表示所有应用共享，`ParentId = 0` 表示顶级模块。页面中的“前端、后台、数据”分组由类型生成，无需增加分组记录。

## 3. 模块与资源加载

| AreaType | 读取入口 | 范围 |
| --- | --- | --- |
| 1 前端 | `GET /base/api/auth/language-resources` | 公共模块和当前会话应用的前端资源 |
| 2 后台 | `ILanguageResourceService.GetBackendTextAsync` | 服务端按应用、模块和文本编码读取。未命中返回 null，调用方提供原文 |
| 3 数据 | `GetListAsync`、`GetDisplayTextsAsync`、`SearchAsync` | 按文本 ID 批量读取，或按模块搜索。不会随页面资源整包下发 |

前端、后台资源各自按类型加载。服务端先解析各条文本的显示值，再按 `AreaCode + TextCode` 合并公共与应用资源。应用内同键文本覆盖公共文本，其他公共键保留。若应用文本缺少阿语，先对该条文本执行语言回退，不会自动借用公共同键的阿语译文。

**后台提示**  Base 和 Bzss 通过 [MessageKeys](../../src/LinkWin.Core/Dtos/MessageKeys.cs) 标记公共异常、权限和校验消息。异常中间件保留中文日志及业务码，只在生成响应时解析译文。FluentValidation 过滤器逐字段处理公共消息，未接入的专用提示保持原样。部署见[后台提示初始化](LanguageAdmin.md#后台提示初始化)。

### 编码与归属

| 用途 | 示例 | 约定 |
| --- | --- | --- |
| 共享控件 | `Common.Button`、`Common.Form`、`Common.Table`、`Common.Message` | 优先复用公共键，保留格式化占位符 |
| 页面文案 | `Page.Country`、`Page.AppsMenu`、`Page.Serv5Attn` | 同一字段的表头和表单标签可共用一个键 |
| 业务名称 | `Auth.AppsInfo`、`Auth.AppsMenu`、`Finis.FeeItem`、`Base.Serv5Attn` | 常用文本编码为 `Name.{记录ID}`，改名或修改业务编码时保持关联 |

应用和菜单名称由各自业务记录维护。菜单接口返回 `menuCode`、`nameLtId`、`names` 和 `menuName`。侧栏和面包屑优先用 `names`，`Common.Menu` 仍承载独立页面标题、欢迎语及兼容资源。菜单路由和权限继续使用原编码。

## 4. 从登录到显示

1. **确定用户语言**。有效的用户偏好 → 已启用的系统默认语言 → 中文。登录、刷新和 `/base/api/auth/me` 返回实际语言。Bzss 复用会话校验结果填充请求语言上下文。
2. **解析单条文本**。当前语言的非空译文 → 系统默认语言的非空译文 → 中文原文。任一步选中中文即使用 `DefaultVal`。
3. **加载界面**。前端通过 `useLanguage()` 读取资源，`ui('Button.Save')` 用于公共文案，`t('Page.Serv5Attn', 'names', '附件名称')` 用于页面文案。资源键缺失时，依次尝试适用的公共内置文案、调用方回退值和文本编码。
4. **切换语言**。`GET /base/api/auth/languages` 返回启用语言，`PUT /base/api/auth/language` 保存偏好。传 `{"language":null}` 恢复跟随系统。当前页面更新，同源标签页通过广播同步，跨端口应用在恢复焦点或会话检查时同步。

| 接口字段 | 含义 |
| --- | --- |
| `languagePreference` | 用户保存的语言 ID，可为空 |
| `language`、`langCode`、`langName` | 实际生效的语言 ID、编码和本名 |
| `isFromRtl` | 页面是否从右向左排版。编码、数字和混合文字可单独指定方向 |

例如系统默认英文，用户选择阿语。提单有阿语译文时显示“بوليصة الشحن”，缺阿语时显示“Bill of Lading (B/L)”，英阿均缺时显示“提单B/L”。用户主动选中文时直接显示“提单B/L”。

## 5. 业务读写示例

以下截取产品服务附件的名称相关字段，省略其他业务必填项。

```json
{
  "attnType": "BL",
  "names": {
    "zh": "提单B/L",
    "en": "Bill of Lading (B/L)",
    "ar": "بوليصة الشحن"
  }
}
```

| 接口场景 | 提交格式 | 保存规则 |
| --- | --- | --- |
| 业务新增、编辑 | `names` 的键是语言编码 | `zh` 必填。未提交的其他语言保持不变，显式传 null 清空对应译文 |
| 语言维护 | `defaultVal` 加 `translations`，后者的键是语言 ID | 中文单独保存，未提交的译文保留，空译文表示清除 |

**写入**。业务服务通过 `DataNameChange.PrepareAsync` 校验名称，调用 `InTransactionAsync`。新增时可先预留文本 ID，插入业务行取得主键后再写正式文本编码。编辑时锁定原记录并校验所属模块，沿用已有文本 ID。业务 SQL 与语言写入共用 `session.Transaction`，任一步失败整体回滚。

**读取**。列表先查询业务行，再批量解析 `NameLtId`。需要编辑或本地切换语言的页面返回 `names`，直接展示时使用 `displayName` 或该接口的兼容字段。前端用 `MultiLangInput` 编辑，`MultiLangText` 展示。避免列表逐行查询译文。

**附件的历史兼容**。初次回填以 `Remark` 为中文原文，之后备注独立维护。新订单把定义编码写入 `tb_Order_ServiceAttn.AttnType`，保留 50 字节限制。订单详情按 `ServAttnId` 和编码关联定义，使用 `NameLtId` 解析当前语言的 `AttnName`，失配时显示建单时的编码。实际文件名保持原值。

## 6. 一致性和运行条件

- 现行方案通过服务层与事务锁 `LinkWin.LanguageAdmin` 校验有效记录的唯一性。检查语言编码、应用内模块编码、模块内文本编码、文本与语言组合。直接写表会绕过服务校验，迁移脚本需自行防重。
- 中文和当前默认语言不能停用或删除。设置新默认时同一事务取消旧默认。停用语言保留已有译文。
- 同一应用内模块编码跨类型唯一，忽略大小写。父子模块须同应用、同类型，禁止循环。存在有效下级或文本时不能变更类型。文本不能移动到其他模块。
- 数据模块由业务流程创建或删除文本。删除前校验关联，避免误删其他业务行使用的文本。删除文本时一并软删除译文。
- 跨库事务要求两个库位于同一 SQL Server 实例，Bzss 连接具备所需的 LinkWinBase 权限。批量查询使用 `OPENJSON`，数据库兼容级别至少为 130。
- 配置、前台和后台文案的绝对过期时间为 30 分钟，业务名称为 10 分钟。每个进程有读取时最多每 5 秒核对一次数据库版本，提交后本实例下次读取立即核对。见[缓存部署及刷新](LanguageAdmin.md#缓存部署及刷新)。

## 7. 新模块接入清单

开发及验收按[新模块接入清单](../../rule/Language.md#新模块接入清单)逐项检查。

## 8. 实现入口

| 层次 | 代码或脚本 |
| --- | --- |
| 语言维护 | [管理接口](../../src/LinkWin.Api.Base/Controllers/Basc/LanguageAdminController.cs) · [管理事务](../../src/LinkWin.Repo.Base/Basc/LanguageAdminSession.cs) |
| 请求语言与资源 | [语言上下文和注册](../../src/LinkWin.Api.Shared/Services/LanguageContext.cs) · [语言解析服务](../../src/LinkWin.Service/Localization/LanguageResourceService.cs) |
| 业务名称 | [名称变更](../../src/LinkWin.Service/Localization/DataNameChange.cs) · [批量解析](../../src/LinkWin.Service/Localization/DataNames.cs) · [模块校验与搜索](../../src/LinkWin.Repository/Localization/DataNameStore.cs) |
| 前端共用 | [语言状态](../../web/shared/i18n/languageStore.ts) · [语言钩子](../../web/shared/i18n/useLanguage.ts) · [多语言输入](../../web/shared/components/MultiLangInput.tsx) · [多语言显示](../../web/shared/components/MultiLangText.tsx) |
| 附件接入示例 | [定义服务](../../src/LinkWin.Serv.Bzss/Base/Serv5AttnService.cs) · [名称及页面文案迁移](../sql/Serv5AttnMenu.sql) · [规则与迁移顺序](Serv5Attn.md) |
