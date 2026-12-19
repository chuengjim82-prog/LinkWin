# 多语言管理与用户语言

## 环境和入口

使用 LinkWinBase 已有的 tb_Basc_Language、tb_Basc_LangArea、tb_Basc_LangText、tb_Basc_LangTextItem 四表。在已建好四张表的环境执行 [LanguageSetup.sql](../sql/LanguageSetup.sql)，补齐 zh、en、ar 和 Base 菜单。脚本保留已有语言设置，初始化需要有效的 BASE 应用和管理员。旧的 BascLangText.sql 三表草案已停用。

同步更新 LinkWin.Api.Base 和 web/LinkWinBase 后，使用 Base 管理员访问「多语言管理」。语言配置对应 /#/languages，语言维护对应 /#/lang-texts。菜单未配置为匿名可用。语言维护写入影响所有应用，因此读写接口均要求 BASE 管理员。

## 日常操作

1. 在语言配置中添加语言，填写中文名称、本名和文字方向。语言编码创建后固定。将新语言设为默认会在同一事务中取消旧默认。已使用的语言可停用，中文及当前默认语言不能停用或删除。
2. 打开语言维护，在公共模块或应用下点击前端、后台或数据分组右侧的加号新增顶级模块。模块右侧加号用于新增下级。移动端通过「模块」打开树。AppsId 为 0 表示公共模块，ParentId 为 0 表示顶级模块。
3. 选中前端或后台模块，新增文本。TextCode 是模块内的稳定编码，TextName 为后台辨识名称，DefaultVal 始终保存中文原文。译文不含中文，按语言 ID 保存。未翻译筛选用于查找缺失的译文。
4. 删除文本会软删除其所有译文。删除模块前需先移除有效子模块与文本。

## 模块类型与加载范围

tb_Basc_LangArea.AreaType 使用 tinyint，保存时必须显式提交 1、2 或 3。每个应用下的分组由页面生成，不写入数据库。可按应用和类型组合筛选。

| AreaType | 维护规则 | 读取方式 |
| --- | --- | --- |
| 1 前端 | 维护页管理 | GET /base/api/auth/language-resources 只返回当前应用和公共模块的前端资源 |
| 2 后台 | 维护页管理 | 服务端调用 GetBackendTextAsync(appsId, areaCode, textCode)，未命中返回 null，由调用方提供原文 |
| 3 数据 | 维护页可编辑已有文本，创建和删除通过 InTransactionAsync 的业务事务执行 | GetListAsync、GetDisplayTextsAsync 按 ID 批量读取，SearchAsync 按模块搜索 |

同一应用内 AreaCode 跨类型唯一，忽略大小写。上级及全部祖先必须同应用、同类型。已有下级或有效文本时不能改类型。切换类型会将上级重置为顶级，选择器排除自身和后代。文本保存时禁止更换模块，避免通过转移文本绕过数据保护。当前没有单独的业务来源标识，数据类型下全部文本按业务管理。

开发库已添加该列，允许 NULL，未设置默认值。其他环境发布前请核对该列及历史记录，并按业务含义补齐类型。未分类记录不参与资源加载。同步更新 Base、Bzss 接口与 Base 前端，旧版模块编辑器不提交 areaType。

## 接口与事务

所有接口使用 Base 的统一响应包装，路径相对 /base/api。

| 方法 | 路径 | 用途 |
| --- | --- | --- |
| GET | /basc/language-catalog | 应用、语言和模块目录 |
| GET | /basc/lang-texts | 按 areaId 分页，支持 keyword、missingLanguageId、page、size |
| POST | /basc/languages、/basc/lang-areas、/basc/lang-texts | 新增，返回主键 |
| PUT、DELETE | 上述各资源路径附加 /{id} | 更新或软删除 |

提交文本时 translations 的键为 LanguageId，值为空表示清除该译文，未提交的语言保持原样。停用语言的历史译文保留。

语言配置、模块、文本和用户偏好写入均在 LinkWinBase 取得事务级应用锁 LinkWin.LanguageAdmin。锁内校验默认语言、模块编码、文本编码、语言状态与翻译唯一性。直接写表会绕过这些校验。

## 后端维护

[LanguageAdminController](../../src/LinkWin.Api.Base/Controllers/Basc/LanguageAdminController.cs) 保留统一的管理入口及授权策略。仓储接口和实现按实体放在 [LinkWin.Repo.Base/Basc](../../src/LinkWin.Repo.Base/Basc) 下的同名目录，服务接口和实现分别放在 [LinkWin.Serv.Base/Basc](../../src/LinkWin.Serv.Base/Basc) 下。CodeGen 跳过这四张表，避免覆盖跨表校验和专用接口。

| 实体 | 管理服务 | 职责 |
| --- | --- | --- |
| Language | LanguageService | 汇总目录、切换默认语言、校验语言引用 |
| LangArea | LangAreaService | 加载应用和模块树、校验父子关系及文本引用 |
| LangText | LangTextAdminService | 分页、搜索、筛选缺失译文、提交文本及译文 |
| LangTextItem | LangTextItemService | 批量加载当前页的有效译文 |

语言和模块通过 [LanguageAdminSession](../../src/LinkWin.Repo.Base/Basc/LanguageAdminSession.cs) 在锁内读取并保存，提交后再刷新缓存和记录变更。文本和译文由 Base 与 Bzss 共用的 [LangTextService](../../src/LinkWin.Service/Localization/LangTextService.cs) 在同一事务内写入。

## 第二批接入

用户管理的默认语言绑定 tb_Auth_User.Language。NULL 表示跟随系统。更新用户时省略 language 会保留原值，显式传 null 才清除。原有 admin 账号编辑限制继续生效。个人偏好接口只接受会话所属用户的语言设置。

| 方法 | 接口 | 说明 |
| --- | --- | --- |
| POST | /base/api/auth/login、/base/api/auth/refresh | 登录及刷新响应增加 language、langCode、langName、isFromRtl |
| GET | /base/api/auth/me | 返回相同的实际生效语言，Bzss 复用此响应填充请求上下文 |
| GET | /base/api/auth/languages | 返回启用的语言列表，language 是实际主键 |
| PUT | /base/api/auth/language | 提交 {"language":null} 跟随系统，或传启用的语言 ID |
| GET | /base/api/auth/language-resources | 按当前会话应用加载前端资源，先合并公共模块，应用内相同模块和文本编码优先 |

解析顺序为有效用户偏好、启用的系统默认语言、中文。每条文本依次尝试实际语言、系统默认语言、中文原文。选择中文直接读取 DefaultVal。langName 使用语言本名。获取选项时从数据库读取真实 ID，不依赖插入顺序。

Base 与 Bzss 都可注入 ICurrentLanguage 和 ILangTextService。GetListAsync 和 GetDisplayTextsAsync 用 OPENJSON 批量传入 ID，两个库须位于同一 SQL Server 实例，兼容级别至少为 130。Bzss 的连接需要具有相应的 LinkWinBase 访问权限。业务写入使用 InTransactionAsync，回调中通过 session.CreateAsync、UpdateAsync、DeleteAsync 维护文本，业务 SQL 使用 session.Transaction 及其连接，提交由外层统一负责。

资源缓存按模块类型、应用和实际语言隔离。成功写入后本进程切换缓存版本。Bzss 通过 /me 的 X-Language-Version 感知 Base 更新，跨实例和其他写入由 15 秒绝对过期兜底。用户偏好在每次校验会话时读取。前端共享 SSO 保留生效语言和当前用户设置方法，后续界面切换以 sso.read() 为准。

## 第三批前端接入

Base 和 Bzss 顶栏显示当前生效语言。选择具体语言保存用户偏好，选择“跟随系统默认语言”写入 null。登录和 /me 返回的 languagePreference 表示用户设置，language 表示实际生效的语言。当前页面保存成功后立即更新，同源标签页通过 BroadcastChannel 通知，跨端口应用在重新获得焦点、恢复可见或下一次可见页面会话检查时同步。

两端共享 web/shared/i18n/useLanguage.ts。公共按钮使用 label('Save')，业务文案可用 t('模块编码', '文本编码', '中文原文')。公共按钮优先读取 Common.Button 资源，缺失时使用内置中英阿文案。Ant Design 语言包支持中文、英文和阿拉伯语，其他语言暂用中文组件文案。页面方向取自 isFromRtl，输入和展示内容独立设置方向。

- MultiLangInput 在 Ant Design Form 中使用，默认按 [name, langCode] 保存，中文必填。可传 languages 自定义 field 路径。语言维护页将中文写到 defaultVal，其他译文写到 translations 下对应的语言 ID。
- MultiLangText 接收以语言编码为键的 value。默认按当前语言、系统默认语言、中文、其他非空译文依次查找。mode 支持 current、all 和 subtitle。指定 language 后只展示该语言，方便核对缺失译文。

本批覆盖公共控件和语言维护页，业务页面固定文案与 Bzss 业务表尚未整体迁移。上线时先更新 Base，再更新 Bzss 和两个前端。

## 选项类别和选项项目

使用 [MoveOptionsToBase.sql](../sql/MoveOptionsToBase.sql) 一次性将业务库的两张选项表移到 LinkWinBase。原表改名归档。迁移时暂停旧接口写入，同时更新 Base、Bzss 的前后端。旧的选项语言回填脚本不再适用。

选项管理入口为管理后台「系统设置 → 选项管理」。BASE 管理员通过 /base/api/basc/option-kinds 和 /base/api/basc/option-items 管理。类别 AppsId 为 0 时公共，其他值对应应用主键。未删除的类别在所属应用内 KindCode 唯一。项目通过 KindId 继承归属。已有类别保留 BZSS 归属。两个列表按 SortIndex、Id 排序。

两个公共数据模块 Basc.OptionKind 和 Basc.OptionItem 沿用原模块主键、语言文本及译文。NameLtId 关联 tb_Basc_LangText.Id。新增时同一事务内先创建临时文本，再写入选项、更新文本编码为 Name.{主键}。编辑和移动保留名称关联，前端提交 names 字典，zh 必填，每种语言最多 250 字符。未提交的译文保持不变，传 null 清空。删除同步软删除名称和译文，类别下有项目时禁止删除。

业务系统调用 /base/api/basc/options/{kindCode}，后端根据登录应用优先查找专属类别，无匹配才使用公共类别。供应商类别使用 SuppType，保存 ItemCode。管理端使用 options.spec.mjs，业务端使用 workspace.spec.mjs 的供应商用例验证。

## 费用单位与费用项目

LinkWinBzss 的 tb_Finis_FeeUnit 和 tb_Finis_FeeItem 均使用非空 int 字段 NameLtId 关联 LinkWinBase 的 tb_Basc_LangText.Id。两个数据模块分别为 BZSS 下的 Finis.FeeUnit 和 Finis.FeeItem，AreaType 均为 3。两张表不再保存 NameCn、NameEn、NameAR。

`/bzss/api/base/fee-unit` 与 `/bzss/api/base/fee-item` 返回 nameLtId、names、displayName。保存提交 names 字典，zh 必填，每种语言最多 250 个字符，未提交的译文保留，null 清除译文。新增在同一事务内先创建文本，再插入业务行并将编码定为 Name.{主键}。编辑沿用关联，删除同步软删除文本和译文。

费用项目仍保存 FeeUnitId，新增和编辑校验单位是否启用。已有费用项目引用时禁止删除单位。列表支持按项目和单位的原文或译文搜索。销售、采购报价及模板以 FeeItemId 保存关联。vw_Base_Serv4ItemCost 提供 FeeItemNameLtId 和 FeeUnitNameLtId，服务端批量解析项目与单位名称。海运订单选择费用时记录当时的单位名称，历史单据不重写。

### 从旧版迁移

1. 备份两张费用表和费用视图，暂停旧版接口写入。仅在旧名称列仍存在且已添加可空 NameLtId 的环境中，在 LinkWinBase 依次运行 [FeeUnitLanguage.sql](../sql/FeeUnitLanguage.sql) 和 [FeeItemLanguage.sql](../sql/FeeItemLanguage.sql)。
2. 核对全部记录和译文，含已软删除记录。在 LinkWinBzss 执行 [FeeLanguageFinalize.sql](../sql/FeeLanguageFinalize.sql)。脚本在同一事务内校验关联、切换视图、删除六个旧列并将两列 NameLtId 改为非空。遇到缺失或冲突时先核对原数据，修复后再运行。
3. 同步发布新版 Bzss 接口和业务前端，验证费用单位、费用项目、产品服务费用、报价和海运订单。已完成清理的库无需再运行两个历史回填脚本。

## 产品服务目录

业务类型、业务子类、产品服务、基础服务分别使用 BZSS 数据模块 Base.Serv1Kind、Base.Serv2Type、Base.Serv3Name 和 Base.Serv4Item。四张业务表只保存非空 NameLtId，指向 LinkWinBase 的 tb_Basc_LangText。相同中文在不同模块有独立译文。业务编码、报价引用、订单引用和服务组成关系保持不变。附件的 FileNameCn、FileNameEn 不在本次迁移范围内。

保存提交 names 字典，zh 必填。未提交的语言保留，显式传 null 清空译文。服务端在同一事务内写入语言文本、业务数据和产品组成。省略 servItemIds 保留组成，传空数组清空启用项，已有订单的产品仍受组成变更限制。查询按当前语言、系统默认语言、中文原文依次回退。视图提供文本编号，服务层批量解析名称。

从旧版升级时暂停旧接口写入，备份四张表和五个视图。在 LinkWinBzss 为四表添加可空 int NameLtId 后执行 [ServiceCatalogLanguage.sql](../sql/ServiceCatalogLanguage.sql)。确认译文、关联和软删除记录均已处理，再执行 [ServiceCatalogFinalize.sql](../sql/ServiceCatalogFinalize.sql)。脚本在事务内重建五个视图、删除旧列并设置 NameLtId 非空。最后同步更新 Bzss 接口和前端。清理完成的库不再执行历史回填脚本。

## 验证

两个前端分别运行 npm run check 和 npm run test:e2e -- language-switch.spec.mjs。Base 另外运行 npm run test:e2e -- languages.spec.mjs language-areas.spec.mjs user-language.spec.mjs。使用已安装的 Edge 时可设置 PLAYWRIGHT_CHANNEL=msedge。浏览器用例模拟接口，验证语言切换、公共资源、深浅主题、窄屏、应用筛选、抽屉和阿文译文提交。
