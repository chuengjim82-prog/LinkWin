# 多语言管理与用户语言

先看 [多语言设计总览](LanguageDesign.md) 了解四表关系、资源分类、语言回退和业务接入。本文用于查阅管理操作、各模块脚本与部署顺序。

## 环境和入口

旧库先在 LinkWinBase 执行 [RenameLangItem.sql](../sql/RenameLangItem.sql)，再执行 [RenameLangText.sql](../sql/RenameLangText.sql)，同步部署 Base、Bzss、Docs。主表为 tb_Basc_LangItem，译文表为 tb_Basc_LangText，通过 LangItemId 关联主表 Id。译文值仍为 LangTextVal。已有语言维护菜单的环境执行 [LangItemRoutes.sql](../sql/LangItemRoutes.sql)，同步更新管理端、Base 和 Bzss。脚本保留 i18n.texts 功能编码和授权，切换菜单、接口路径及 Page.LangItem 资源模块。

使用 LinkWinBase 已有的 tb_Basc_Language、tb_Basc_LangArea、tb_Basc_LangItem、tb_Basc_LangText 四表。按下文「导航菜单和页面标题」中的部署顺序执行 [LanguageSetup.sql](../sql/LanguageSetup.sql)，补齐 zh、en、ar 和 Base 菜单。脚本保留已有语言设置，初始化需要有效的 BASE 应用和管理员。旧的 BascLangText.sql 三表草案已停用。

同步更新 LinkWin.Api.Base 和 web/LinkWinBase 后，使用 Base 管理员访问「语言管理」。语言配置对应 /#/basc/language，语言维护对应 /#/basc/lang-item。菜单未配置为匿名可用。语言维护写入影响所有应用，因此读写接口均要求 BASE 管理员。

## 中文名称副本

业务表的 NameLtCn 和原文统一使用 nvarchar(250)。NameLtCn 复制 LinkWinBase.dbo.tb_Basc_LangItem.DefaultVal，供直接查询和中文报表使用。名称关联和语言回退仍由 NameLtId 驱动。已删除记录按原关联保留中文，archive 归档表不参与。带前缀的视图列沿用相同前缀。数据模块的中文通过所属业务表单修改，语言维护页可修改译文。前端和后台文案模块仍可编辑原文。

### 部署与检查

1. 三库须位于同一实例。在旧版业务迁移及菜单初始化完成后暂停写入，保留备份。核对 [表清单](../sql/NameLtCnRows.sql) 和 [视图清单](../sql/NameLtCnViews.sql)。此版本覆盖 Base 14 张表、Bzss 12 张表（含 PodPort 和 CityStation）、Docs 3 张表。OCR 表回填会更新 SQL Server rowversion，已打开的编辑页需刷新。
2. 在 doc/sql 目录用具备相应权限的连接执行以下命令。迁移脚本在一个事务内补列、回填、更新视图并安装支持中文副本的菜单初始化过程。检查脚本仅查询。出现缺失关联时先核对业务 ID 和文本归属，不按编码猜测中文。

   ```powershell
   sqlcmd -b -f 65001 -d LinkWinBase -i NameLtCn.sql
   sqlcmd -b -f 65001 -d LinkWinBase -i NameLtCnCheck.sql
   ```
3. 核对 Missing、Mismatch 均为 0，再更新 Base、Bzss、Docs 接口及管理前端。新增写入或改名后再执行检查。重复迁移的 Updated 应为 0。
4. 历史脚本和直接 SQL 可绕过服务层。导入旧数据、重建视图或运行旧初始化脚本后，恢复业务写入前重新执行 [迁移](../sql/NameLtCn.sql) 和 [只读检查](../sql/NameLtCnCheck.sql)。新增名称表时同步扩充两份清单、对应实体及写入逻辑。

## 数据检查

在「语言维护」点击「数据检查」运行全应用只读检查。按应用、模块、目标语言或问题类型筛选后，导出会包含所有匹配页的 CSV 数据。修订资源后点击「重新检查」获取最新结果。导出文件可能包含业务名称，请按管理权限保管。

- 启用语言中除 zh 外，译文缺失、已删除或仅含空白均计入缺失。仅当原文含汉字且译文与原文相同时提示重复，保留人工判断。
- 同模块有效资源编码重复、资源所属模块不存在、已删除或类型异常会列为问题。业务名称必须关联数据模块。
- 中文副本逐字比较，包含尾部空格。已删除业务记录仍计入引用。数据模块中未被检查范围内任何记录引用的有效资源标为疑似孤立，使用代码动态读取的资源需另外核对。检查不会自动修复或删除。
- 部署时在 LinkWinBase 执行 [LanguageHealth.sql](../sql/LanguageHealth.sql)，补齐 Page.LangItem 文案并复用语言维护查询权限。接口为 `GET /api/basc/lang-item/health`。Base 数据库连接需能读取 Base、Bzss、Docs 的目标表。缺表或权限不足时检查失败，不出具部分报告。
- 新增业务名称表时同步更新 [检查范围](../../src/LinkWin.Repo.Base/Basc/LangItem/LangItemRepository.Health.cs) 和 [中文副本清单](../sql/NameLtCnRows.sql)。归档表不纳入检查。

### 批量补译

在「语言维护 → 数据检查」筛选需要处理的范围，选择「批量补译」。按目标语言分组，每批最多 50 条。可手工填写，或点击「复用本地译文」。只复用中文原文逐字相同、目标语言相同且译法唯一的有效译文，已有草稿不会被覆盖。请结合应用、模块和文本编码判断译法是否适用。系统不调用外部翻译服务。

批量粘贴按当前空白项的显示顺序填入，每条一行。粘贴行数必须与空白项数相同，每条最多 250 个字符。只需处理部分记录时直接填写对应输入框。请保留原文中的占位符，例如 `{name}`。点击「预览」核对，确认后仅提交已填写的译文。

部署时在 [数据检查](#数据检查) 初始化之后执行 [LanguageBatch.sql](../sql/LanguageBatch.sql)。检查沿用查询权限，`PUT /api/basc/lang-item/missing` 复用语言维护编辑权限。保存时在语言管理事务内核对资源、原文、启用语言和现有译文，冲突则整批回滚。失败后草稿保留在当前窗口，重新检查前请另存需要保留的草稿。提交成功后刷新缓存、记录审计并重新检查。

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
| 3 数据 | 维护页可编辑已有译文，中文原文只读，创建、中文改名和删除通过 InTransactionAsync 的业务事务执行 | GetListAsync、GetDisplayTextsAsync 按 ID 批量读取，SearchAsync 按模块搜索 |

同一应用内 AreaCode 跨类型唯一，忽略大小写。上级及全部祖先必须同应用、同类型。已有下级或有效文本时不能改类型。切换类型会将上级重置为顶级，选择器排除自身和后代。文本保存时禁止更换模块，避免通过转移文本绕过数据保护。当前没有单独的业务来源标识，数据类型下全部文本按业务管理。

开发库已添加该列，允许 NULL，未设置默认值。其他环境发布前请核对该列及历史记录，并按业务含义补齐类型。未分类记录不参与资源加载。同步更新 Base、Bzss 接口与 Base 前端，旧版模块编辑器不提交 areaType。

## 接口与事务

所有接口使用 Base 的统一响应包装，路径相对 /base/api。

| 方法 | 路径 | 用途 |
| --- | --- | --- |
| GET | /basc/language | 应用、语言和模块目录 |
| GET | /basc/lang-item | 按 areaId 分页，支持 keyword、missingLanguageId、page、size |
| POST | /basc/language、/basc/lang-area、/basc/lang-item | 新增，返回主键 |
| PUT、DELETE | 上述各资源路径附加 /{id} | 更新或软删除 |

提交文本时 translations 的键为 LanguageId，值为空表示清除该译文，未提交的语言保持原样。停用语言的历史译文保留。

语言配置、模块、文本和用户偏好写入均在 LinkWinBase 取得事务级应用锁 LinkWin.LanguageAdmin。锁内校验默认语言、模块编码、文本编码、语言状态与翻译唯一性。直接写表会绕过这些校验。

## 后端维护

[LanguageAdminController](../../src/LinkWin.Api.Base/Controllers/Basc/LanguageAdminController.cs) 保留统一的管理入口及授权策略。仓储接口和实现按实体放在 [LinkWin.Repo.Base/Basc](../../src/LinkWin.Repo.Base/Basc) 下的同名目录，服务接口和实现分别放在 [LinkWin.Serv.Base/Basc](../../src/LinkWin.Serv.Base/Basc) 下。CodeGen 跳过这四张表，避免覆盖跨表校验和专用接口。

| 实体 | 管理服务 | 职责 |
| --- | --- | --- |
| Language | LanguageService | 汇总目录、切换默认语言、校验语言引用 |
| LangArea | LangAreaService | 加载应用和模块树、校验父子关系及文本引用 |
| LangItem | LangItemService | 分页、搜索、筛选缺失译文、提交文本及译文 |
| LangText | LangTextService | 批量加载当前页的有效译文 |

语言和模块通过 [LanguageAdminSession](../../src/LinkWin.Repo.Base/Basc/LanguageAdminSession.cs) 在锁内读取并保存，提交后再刷新缓存和记录变更。文本和译文由 Base 与 Bzss 共用的 [LanguageResourceService](../../src/LinkWin.Service/Localization/LanguageResourceService.cs) 在同一事务内写入。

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

Base 与 Bzss 都可注入 ICurrentLanguage 和 ILanguageResourceService。GetListAsync 和 GetDisplayTextsAsync 用 OPENJSON 批量传入 ID，两个库须位于同一 SQL Server 实例，兼容级别至少为 130。Bzss 的连接需要具有相应的 LinkWinBase 访问权限。业务写入使用 InTransactionAsync，回调中通过 session.CreateAsync、UpdateAsync、DeleteAsync 维护文本，业务 SQL 使用 session.Transaction 及其连接，提交由外层统一负责。

资源缓存按版本、类型、应用和实际语言隔离，见[缓存部署及刷新](#缓存部署及刷新)。用户偏好在每次校验会话时读取。前端共享 SSO 保留生效语言和当前用户设置方法，后续界面切换以 sso.read() 为准。

## 第三批前端接入

Base 和 Bzss 顶栏显示当前生效语言。选择具体语言保存用户偏好，选择“跟随系统默认语言”写入 null。登录和 /me 返回的 languagePreference 表示用户设置，language 表示实际生效的语言。当前页面保存成功后立即更新，同源标签页通过 BroadcastChannel 通知，跨端口应用在重新获得焦点、恢复可见或下一次可见页面会话检查时同步。

两端共享 web/shared/i18n/useLanguage.ts。公共按钮使用 label('Save')，业务文案可用 t('模块编码', '文本编码', '中文原文')。公共按钮优先读取 Common.Button 资源，缺失时使用内置中英阿文案。Ant Design 语言包支持中文、英文和阿拉伯语，其他语言暂用中文组件文案。页面方向取自 isFromRtl，输入和展示内容独立设置方向。

- MultiLangInput 在 Ant Design Form 中使用，默认按 [name, langCode] 保存，中文必填。可传 languages 自定义 field 路径。语言维护页将中文写到 defaultVal，其他译文写到 translations 下对应的语言 ID。
- MultiLangText 接收以语言编码为键的 value。默认按当前语言、系统默认语言、中文、其他非空译文依次查找。mode 支持 current、all 和 subtitle。指定 language 后只展示该语言，方便核对缺失译文。

本批覆盖公共控件和语言维护页，业务页面固定文案与 Bzss 业务表尚未整体迁移。上线时先更新 Base，再更新 Bzss 和两个前端。

## 后端公共名称接入

- 列表和详情使用 IDataNameDto 与 DataNames.ResolveAsync。先映射 DTO，再一次读取整批 NameLtId。缺失关联的显示值由调用方指定，避免把编码作为中文原文保存。
- 单个非空 NameLtId 的自增表可实现 IDataNameRow，仓储继承 DataNameRepository<T>。指定 DataNameStore.Public 或 DataNameStore.Bzss、模块编码和业务名称。NameAreaAsync 在当前事务中检查数据模块归属和有效记录间的重复关联。
- 写入前调用 DataNameChange.PrepareAsync，使用 ILanguageResourceService.InTransactionAsync 开启会话。在同一事务中锁定记录、校验业务约束和模块，再调用 SaveRowAsync。新增由回调插入业务行并回填主键，编辑时由调用方继续保存业务行。提交后记录审计。
- 删除前的引用检查在仓储重写 ValidateDeleteAsync。DeleteNamedAsync 返回的审计操作在事务成功提交后执行。
- 菜单树、部门、产品组合和保留兼容列的基础资料使用各自的事务逻辑，通过 ReserveAsync 预留文本。订单状态沿用业务范围和状态码组成的文本编码。
- 名称搜索使用 DataNameStore.Matches，关键词绑定到 @kw。查询范围与显示一致，限有效数据模块下的中文原文及已启用语言的有效译文。

## 选项类别和选项项目

选项管理、费用单位和费用项目共用 [OptionFeeUILanguage.sql](../sql/OptionFeeUILanguage.sql)。在 LinkWinBase 执行后，分别在 Page.Options、Page.FeeUnit、Page.FeeItem 中维护页面文案（AppsId=0，AreaType=1）。脚本只补缺失资源和译文，重复执行不会替换已有文案。前端回退文案见 `web/shared/i18n/optionFee.ts`。

费用页的 Tab 用于页签，Title 用于编辑标题。FeeUnit 的 Disabled 请保留 `{name}`，用于显示已停用的单位名称。选项类别下拉框依次尝试当前语言、系统默认语言和中文原文，保存时仍使用类别 ID。

使用 [MoveOptionsToBase.sql](../sql/MoveOptionsToBase.sql) 一次性将业务库的两张选项表移到 LinkWinBase。原表改名归档。迁移时暂停旧接口写入，同时更新 Base、Bzss 的前后端。旧的选项语言回填脚本不再适用。

选项管理入口为管理后台「系统设置 → 选项管理」。BASE 管理员通过 /base/api/basc/option-kind 和 /base/api/basc/option-item 管理。类别 AppsId 为 0 时公共，其他值对应应用主键。未删除的类别在所属应用内 KindCode 唯一。项目通过 KindId 继承归属。已有类别保留 BZSS 归属。两个列表按 SortIndex、Id 排序。

两个公共数据模块 Basc.OptionKind 和 Basc.OptionItem 沿用原模块主键、语言文本及译文。NameLtId 关联 tb_Basc_LangItem.Id。新增时同一事务内先创建临时文本，再写入选项、更新文本编码为 Name.{主键}。编辑和移动保留名称关联，前端提交 names 字典，zh 必填，每种语言最多 250 字符。未提交的译文保持不变，传 null 清空。删除同步软删除名称和译文，类别下有项目时禁止删除。

业务系统调用 /base/api/basc/option/{kindCode}，后端根据登录应用优先查找专属类别，无匹配才使用公共类别。供应商类别使用 SuppType，保存 ItemCode。管理端使用 options.spec.mjs，业务端使用 workspace.spec.mjs 的供应商用例验证。

## 费用单位与费用项目

LinkWinBzss 的 tb_Finis_FeeUnit 和 tb_Finis_FeeItem 均使用非空 int 字段 NameLtId 关联 LinkWinBase 的 tb_Basc_LangItem.Id。两个数据模块分别为 BZSS 下的 Finis.FeeUnit 和 Finis.FeeItem，AreaType 均为 3。两张表不再保存 NameCn、NameEn、NameAR。

`/bzss/api/finis/fee-unit` 与 `/bzss/api/finis/fee-item` 返回 nameLtId、names、displayName。保存提交 names 字典，zh 必填，每种语言最多 250 个字符，未提交的译文保留，null 清除译文。新增在同一事务内先创建文本，再插入业务行并将编码定为 Name.{主键}。编辑沿用关联，删除同步软删除文本和译文。

费用项目仍保存 FeeUnitId，新增和编辑校验单位是否启用。已有费用项目引用时禁止删除单位。列表支持按项目和单位的原文或译文搜索。销售、采购报价及模板以 FeeItemId 保存关联。vw_Base_Serv4ItemCost 提供 FeeItemNameLtId 和 FeeUnitNameLtId，服务端批量解析项目与单位名称。海运订单选择费用时记录当时的单位名称，历史单据不重写。

### 从旧版迁移

1. 备份两张费用表和费用视图，暂停旧版接口写入。仅在旧名称列仍存在且已添加可空 NameLtId 的环境中，在 LinkWinBase 依次运行 [FeeUnitLanguage.sql](../sql/FeeUnitLanguage.sql) 和 [FeeItemLanguage.sql](../sql/FeeItemLanguage.sql)。
2. 核对全部记录和译文，含已软删除记录。在 LinkWinBzss 执行 [FeeLanguageFinalize.sql](../sql/FeeLanguageFinalize.sql)。脚本在同一事务内校验关联、切换视图、删除六个旧列并将两列 NameLtId 改为非空。遇到缺失或冲突时先核对原数据，修复后再运行。
3. 同步发布新版 Bzss 接口和业务前端，验证费用单位、费用项目、产品服务费用、报价和海运订单。已完成清理的库无需再运行两个历史回填脚本。

## 产品服务目录

关联页面在 LinkWinBase 执行 [ServiceRelationsUILanguage.sql](../sql/ServiceRelationsUILanguage.sql)。产品组成沿用 Page.Serv3Name，附件和费用分别维护在 Page.Serv4ItemAttn、Page.Serv4ItemCost。三者均为公共前端模块（AppsId=0，AreaType=1）。脚本保留已有译文，维护时请保留 {name}、{count} 占位符。费用项目和基础服务使用已有名称译文。缴费类型按系统选项 PayFeeType 显示名称，保存数字编码。

产品服务费用在 LinkWinBzss 执行 [Serv4ItemCostKind.sql](../sql/Serv4ItemCostKind.sql) 后同步更新业务 API 和前端。迁移根据原基础服务回填 ServKindId，并更新费用视图。查询「全部」只传当前 ServKindId，查询「通用」同时传 ServItemId 为 0，查询具体基础服务传对应 ID。「通用」费用按业务类型单独保存。

该脚本还将费用表和视图的“是否必缴”字段从 `IsNecessary` 改为 `IsRequired`，保留原值。对应的 JSON 字段为 `isRequired`。在 LinkWinBase 重跑 [ServiceRelationsUILanguage.sql](../sql/ServiceRelationsUILanguage.sql) 可同步更新 `Page.Serv4ItemCost` 下的字段键，保留语言记录 ID 和已有译文。

业务收支定义在 LinkWinBase 执行 [FeeItemXsLanguage.sql](../sql/FeeItemXsLanguage.sql) 补充 `Page.FeeItemX` 的中英阿文案。移除确认文案需保留 `{kind}`、`{name}` 和 `{scope}`。子类名称沿用 `Base.Serv2Type` 的译文。

完成中文名称副本迁移后，在 `doc/sql` 目录用 SQLCMD 对 LinkWinBzss 执行 [FeeItemXs.sql](../sql/FeeItemXs.sql)，同步更新业务 API 和前端。旧 `ServTypeId=0` 迁为通用，其余值保存在 `tb_Finis_FeeItemXs`。新增、批量新增和编辑均传 `isCommon` 与 `servTypeIds`。通用时传空数组，关闭通用时至少选择当前业务类型下的一个子类。列表按 `servTypeId` 查询时同时返回通用定义和适用该子类的定义。报价按同一规则选费，产品服务费用仍按业务类型和基础服务选费。

已建三列子表的环境单独执行 [FeeItemXsAudit.sql](../sql/FeeItemXsAudit.sql) 并同步更新业务 API。首次迁移已包含这一步。升级前暂停收支定义写入，旧关联沿用所属定义的创建信息。取消勾选、改为通用或删除定义时，系统软删除对应的有效关联并记录操作人和 UTC 时间。重新勾选会创建新记录。

在 LinkWinBase 执行 [ServiceCatalogUILanguage.sql](../sql/ServiceCatalogUILanguage.sql) 初始化四个公共前端模块（AppsId=0，AreaType=1）。Page.Serv1Kind、Page.Serv2Type、Page.Serv3Name、Page.Serv4Item 分别维护业务类型、业务子类、产品服务、基础服务的界面文案。列表和表单按字段名共用资源，GuideTitle 的 {name} 表示分类标题，Guide1 等按配置说明中的显示顺序排列。重复执行脚本保留已有译文。业务记录名称仍由对应的 Base.* 数据模块维护。

业务类型、业务子类、产品服务、基础服务分别使用 BZSS 数据模块 Base.Serv1Kind、Base.Serv2Type、Base.Serv3Name 和 Base.Serv4Item。四张业务表以非空 NameLtId 关联 LinkWinBase 的 tb_Basc_LangItem，并用 NameLtCn 保存中文副本。相同中文在不同模块有独立译文。业务编码、报价引用、订单引用和服务组成关系保持不变。

保存提交 names 字典，zh 必填。未提交的语言保留，显式传 null 清空译文。服务端在同一事务内写入语言文本、业务数据和产品组成。省略 servItemIds 保留组成，传空数组清空启用项，已有订单的产品仍受组成变更限制。查询按当前语言、系统默认语言、中文原文依次回退。视图提供文本编号，服务层批量解析名称。

从旧版升级时暂停旧接口写入，备份四张表和五个视图。在 LinkWinBzss 为四表添加可空 int NameLtId 后执行 [ServiceCatalogLanguage.sql](../sql/ServiceCatalogLanguage.sql)。确认译文、关联和软删除记录均已处理，再执行 [ServiceCatalogFinalize.sql](../sql/ServiceCatalogFinalize.sql)。脚本在事务内重建五个视图、删除旧列并设置 NameLtId 非空。最后同步更新 Bzss 接口和前端。清理完成的库不再执行历史回填脚本。

## 公共界面文案

在 LinkWinBase 执行 `doc/sql/CommonUILanguage.sql`，为 Base、Bzss 初始化公共前端模块（`AppsId=0`、`AreaType=1`）。脚本可重复执行，保留已有文案和译文。

| 模块 | 用途 |
| --- | --- |
| Common.Button | 查询、新增、编辑、保存等操作 |
| Common.Form | 查询条件、输入提示、表单校验 |
| Common.Table | 分页范围、总条数、列表状态 |
| Common.Message | 操作确认、成功和失败提示 |

组件通过 `useLanguage()` 返回的 `ui` 读取资源，例如 `ui('Table.Total', { count: total })`。优先使用接口返回的文案，资源不可用时使用 `web/shared/i18n/common.ts` 内置的中、英、阿文案。维护译文时保留 `{count}`、`{start}`、`{end}` 等占位符，可按语序调整位置。保存后刷新页面核对。其他实例在下次版本检查时感知变更。

## 导航菜单和页面标题

### 部署顺序

- 已迁移或新建的 LinkWinBase（菜单表已有 NameLtId）先执行 [MenuSeed.sql](../sql/MenuSeed.sql)，再执行 [LanguageSetup.sql](../sql/LanguageSetup.sql)、[MenuLanguage.sql](../sql/MenuLanguage.sql) 和所需菜单脚本。安装过程使用支持 GO 分批的客户端。应用日常运行不调用该过程。
- 旧库只有 MenuName 时先暂停菜单维护。执行 LanguageSetup.sql 初始化语言，此时跳过菜单。执行 MenuLanguage.sql 补齐旧版资源，再运行 [AppsMenuLanguage.sql](../sql/AppsMenuLanguage.sql) 迁移名称。按应用、菜单编码和中文原文匹配旧资源，缺少有效菜单的英阿译文时回滚。核对原文与译文后重试。
- 旧库迁移后部署新版 Base 和两套前端，确认旧版 Base 已下线，核验菜单树后执行 [AppsMenuLanguageFinalize.sql](../sql/AppsMenuLanguageFinalize.sql)。再按已迁移库的顺序安装过程和初始化菜单。应用表也需完成下文的应用名称迁移。

### 菜单初始化

公共过程 dbo.usp_LinkWinSeedMenu 在调用方事务中按应用编码和菜单编码定位菜单。Auth.AppsMenu 为公共数据模块（AppsId=0，AreaType=3），名称编码为 Name.菜单ID。仅为新菜单写入中文原文。已有菜单在中文一致时补齐缺失的英阿译文，保留人工维护的文字、授权、图标和排序。遇到目录缺失、路由冲突或名称关联异常时停止，请核对对应应用及菜单编码。每个文件单独执行。

| 脚本 | 内容 |
|---|---|
| [LanguageSetup.sql](../sql/LanguageSetup.sql) | 初始语言、语言管理目录及两个页面 |
| [HomeMenu.sql](../sql/HomeMenu.sql) | 基础、业务及已登记财务应用的首页，新增时仅顺移连续占用的排序号 |
| [CodexMenu.sql](../sql/CodexMenu.sql) | 管理后台系统设置和单据编码 |
| [DeveloperMenus.sql](../sql/DeveloperMenus.sql) | 开发管理、组件展示和组件手册 |
| [LogsMenu.sql](../sql/LogsMenu.sql) | 系统日志及五个日志页面 |
| [SeaOrdersMenu.sql](../sql/SeaOrdersMenu.sql) | 订单管理、海运订单，旧版一级海运订单移入目录并保留 ID |
| [OrderStatusMenu.sql](../sql/OrderStatusMenu.sql) | 业务状态定义，依赖 bzss.serv，维护通用和指定基础服务的状态 |
| [FeeItemXMenu.sql](../sql/FeeItemXMenu.sql) | 业务收支定义，依赖 bzss.serv。重跑时同步原菜单和操作的默认名称，保留自定义译文 |

### 资源核对

[MenuResourceAudit.sql](../sql/MenuResourceAudit.sql) 只读对比 Common.Menu 和菜单数据。matched 表示中文及现有译文一致，different 需要人工核对，missing-link 表示名称关联缺失。shared 标识公共首页，independent 表示无对应菜单节点，包含欢迎语、应用标题、日志概览和新增海运订单。保留旧资源作为兼容回退。删除 MenuName 后，MenuLanguage.sql 仅初始化共享和独立文案。日常在菜单管理中维护 names，中文必填，菜单与名称在同一事务中写入。

菜单接口返回 menuCode、nameLtId、names 和当前语言的 menuName。侧栏、首页和面包屑优先使用 names。Base 在返回 Common.Menu 时按当前应用的菜单编码覆盖对应标题，保留旧资源及 Welcome、home.logs 等非菜单文案。AppTitle 取应用名称。修改菜单后刷新已打开的页面可重新读取标题。系统日志目录使用 logs 编码过滤，子页面按 /logs/ 路径过滤。

## 国家、城市和币种

界面文案在 LinkWinBase 执行 [ReferenceUILanguage.sql](../sql/ReferenceUILanguage.sql) 初始化。Base 和 Bzss 共用 Page.Country、Page.City、Page.Currency（AppsId=0，AreaType=1）。列表列名与表单标签按字段名共用资源，例如 Page.Country 的 code2 对应二字码。Title 用于新增、编辑标题，Base 币种页沿用 ListTitle。国家选择框的 LoadFailed 译文须保留 `{error}`。脚本可重复执行，保留现有译文。前端回退文案见 `web/shared/i18n/reference.ts`。

国家表改为 tb_Basc_Country 后，在 LinkWinBase 执行 [MigrateBascCountry.sql](../sql/MigrateBascCountry.sql)。国家名称使用非空的 NameLtId 关联公共数据模块 Basc.Country（AppsId=0，AreaType=3）。文本编码为 Name.{Id}，名称和排序随 Code2、SortIndex 一起保存。

币种表改为 tb_Basc_Currency 后，在 LinkWinBase 执行 [MigrateBascCurrency.sql](../sql/MigrateBascCurrency.sql)。脚本将公共数据模块 Base.Currency 更名为 Basc.Currency，保留原有 NameLtId 和译文。币种名称从多语言表读取，文本编码为 Name.{Id}，文本名称为币种编码。新增时先预留名称 ID，再在同一事务中保存币种和名称。

城市表改为 tb_Basc_City 后，在 LinkWinBase 执行 [MigrateBascCity.sql](../sql/MigrateBascCity.sql)。脚本将公共数据模块 Base.City 更名为 Basc.City，保留 NameLtId、所属国家和已有译文。城市名称使用 Name.{Id} 作为文本编码、City.{Id} 作为文本名称。新库通过 [ReferenceLanguage.sql](../sql/ReferenceLanguage.sql) 初始化国家、城市和币种的公共数据模块。

列表和详情返回 nameLtId、displayName、names。写入 names 时 zh 必填，省略的语言保留，清空译文可传 null。公司和客户的城市选择器按当前语言显示并支持按译名搜索。选中后保存中文原名，已存地址按原值回显。报价保存币种代码。

## 客户、供应商和客户收货地址

在 LinkWinBase 执行 [PartnerUILanguage.sql](../sql/PartnerUILanguage.sql)，初始化 Page.Customer、Page.Supplier 和 Page.CsReceiver（AppsId=0，AreaType=1）。脚本可重复执行，保留已有译文。Name 为列表合并名称列的标题，nameCn、nameEn、nameLc 分别用于编辑表单。城市选择器的提示使用 Page.Customer 资源，维护时保留 {limit}、{name}、{error} 等占位符。

客户仍保存独立的登记名称。中文界面优先中文名，英文界面优先英文名。阿语界面优先显示含阿拉伯文字母的本地名，否则优先英文名。这是按文字判断的显示规则，无法准确识别语言。列表副行保留其他不重复的名称。供应商通过 [SupplierTypesAndNames.sql](../sql/SupplierTypesAndNames.sql) 迁移至 Base.Supplier 数据模块，名称使用 names 和 NameLtId，中文必填。类别提交 suppTypes 编码数组，查询仍用 suppType 单值筛选。tb_Base_SuppType 仅启用且未删除的关联生效，完成迁移后执行 [DropSupplierLegacyColumns.sql](../sql/DropSupplierLegacyColumns.sql)，删除供应商表的 NameEn、NameCn、NameLc、SuppType。视图保留 NameLtId，名称由服务层批量解析，类别来自关联表。收货地址仍按客户 ID 关联。

已完成供应商旧列迁移的环境，先部署兼容新旧视图的 Bzss，确认外部调用不再读取视图的 NameCn、NameEn、NameLc 和 Statust 列，并检查同义词的跨库及动态引用。然后在 doc/sql 目录通过 sqlcmd -b -f 65001 执行 [BzssViewDataNames.sql](../sql/BzssViewDataNames.sql)，目标库为 LinkWinBzss。脚本在同一事务更新供应商、清关代理、海关、船公司、清关口岸和业务状态六个视图，核对记录及名称关联后清理旧版主表的 dbo.tb_Basc_LangText 同义词。海运订单的单据匹配别名由后端提供。仓储的多语言搜索仍需访问 LinkWinBase。

## 提单收件人与相关文件

在 LinkWinBase 执行 [ConsigneeUILanguage.sql](../sql/ConsigneeUILanguage.sql) 补充 Page.Consignee（AppsId=0，AreaType=1）。重复执行保留已有译文。Name 为列表名称列，nameEn 和 nameLc 对应独立的登记名称。阿语界面在本地名称含阿拉伯文字母时优先显示本地名，其他情况优先英文名，重复名称仅显示一次。

附件类型 ConsigneeCR、VATCertificate、NationalAddress、ConsigneeLOA 使用原始编码查找译文，未配置的类型保留编码。文件操作提示中的 {name} 为类型名称，ChunkCount 的 {count} 为分片数。FileNameO、FileNameN 和附件绑定 ID 不参与翻译。替换时先上传并绑定新文件，再清理原文件。

业务系统的收件人资料、清关授权函和海运订单附件共用 UploadConfirmDialog。点击上传、重新上传或补传直接选择文件，取消选择时页面保持原状。选定后弹窗显示文件信息及上传方式，可以重新选择或拖入文件替换，点击“开始上传”后才发送文件。基础系统文件管理和海运订单的报关单、货柜凭证也先选择文件，再打开各自的业务表单。

## 清关授权码与授权函

在 LinkWinBase 执行 [ConsigneeNoUILanguage.sql](../sql/ConsigneeNoUILanguage.sql) 补充 Page.ConsigneeNo（AppsId=0，AreaType=1）。重复执行保留已有译文。授权函复用 Page.Consignee 文件提示及公共按钮和消息。替换时先上传并绑定新文件，再清理旧文件。

授权类型和有效次数保留原有英文选项及数值映射。列表沿用接口返回的提单收件人及清关口岸名称，下拉选项继续显示编码和英文名。

## 数据资源

在 LinkWinBase 安装 `doc/sql/MenuSeed.sql` 后执行 `doc/sql/DataInfoLanguage.sql`。脚本初始化公共数据模块 `Auth.DataInfo` 和管理后台菜单 `auth.data-infos`。页面路径为 `/auth/data-info`，Base 接口为 `/api/auth/data-info`，沿用 AccountAdmin 策略。

资源按应用组织，编码在应用内唯一。目录（DataType=1）可包含目录和数据资源（DataType=2），数据资源不能有下级。名称使用 NameLtId，中文必填，可按译文搜索。系统预设节点只读。有效功能或数据角色规则引用的节点不能删除或更改应用、类型和编码。

本页维护资源定义，不分配角色权限，也不改变功能与数据资源的关联。

## 功能名称

在 LinkWinBase 执行 `doc/sql/CrudInfoLanguage.sql` 初始化公共数据模块 `Auth.CrudInfo`（AppsId=0，AreaType=3）。脚本可重复执行，前提是功能表已经使用非空的 NameLtId。

功能本身必须归属有效应用，父子功能须在同一应用下。新增和编辑提交 `names`，中文必填。查询返回 `names`、`displayName` 和兼容字段 `crudName`。名称关联由服务端维护。

功能未关联数据资源时 DataInfoId 为 0。功能表单提供数据资源选择器，目录不可选。后端校验关联资源与功能属于同一应用。编辑时未提交该字段或传入 null 会保留原关联。

## 功能、功能接口与数据资源页面

在 LinkWinBase 执行 [PermissionUILanguage.sql](../sql/PermissionUILanguage.sql)，补齐 `Page.CrudInfo`、`Page.CrudItem` 和 `Page.DataInfo` 三个公共前端模块。重复执行保留已有译文。前端回退文案见 `web/shared/i18n/permissions.ts`。

维护译文时请保留 `{name}`、`{id}` 和 `{method}`。路径说明中的 `/api/basc/company/{id}` 为接口模板示例。HTTP 方法、业务动作编码和接口路径按原值提交。

## 基础服务附件

按[业务附件定义迁移顺序](Serv5Attn.md)升级。旧库的 Serv4ItemAttnLanguage.sql 和 Serv4ItemAttnUILanguage.sql 仅用于拆分前的初始化。Serv5AttnMenu.sql 将原数据模块改名为 Base.Serv5Attn，保留语言文本 ID 和翻译。附件名称在业务附件定义中维护，备注修改不会覆盖名称。定义和规则两页分别使用 Page.Serv5Attn 和 Page.Serv4ItemAttn。

已有 LinkWinBzss 库执行 [OrderAttachmentType.sql](../sql/OrderAttachmentType.sql)，将 tb_Order_ServiceAttn.AttnName 原列改名为 AttnType。同步更新 Bzss 和业务前端，旧版服务依赖原列名。新建订单时将模板 AttnType 保存到订单同名列，长度上限为 50 字节。

订单详情、附件操作返回值和缺件提示均按模板 ID 与 AttnType 匹配当前语言的名称。接口的 AttnName 用于显示，无法匹配译名时返回 AttnType。上传文件原名仍为 FileNameO。改名不修改历史订单、文件名或附件绑定。

## 业务状态定义

现有库先按[状态升级步骤](SeaOrderConfiguredFlow.md#从-serv5status-升级)原地迁移，再按需补充文案。BZSS 的 `Base.Serv6Status` 保存业务状态名称，公共页面模块 `Page.Serv6Status` 保存页面文案，`Common.Form` 的 `Serv6Status` 保存标题。菜单名称继续通过原 `NameLtId` 读取。

迁移保留模块 ID、文本 ID 和自定义翻译。`Common.Menu` 中的备用菜单键同步为 `bzss.serv6-statuses`，原版“订单状态”及其英、阿文默认译文同步更新为“业务状态定义”及对应译文。

在 LinkWinBase 执行 [OrderServiceStatusUILanguage.sql](../sql/OrderServiceStatusUILanguage.sql) 初始化业务状态定义及基础服务筛选文案。回退文案位于 `web/LinkWinBzss/src/i18n/statusTexts.ts`。

状态和业务分类名称按当前语言、系统默认语言、中文、接口显示名的顺序回退。状态码、状态值、层级值和流转目标不参与翻译。上级状态保存记录 ID，下一状态 Y 和 N 保存状态值。

## 首页、日志概览、日志查询和登录

在 LinkWinBase 执行 `doc/sql/HomeLogsUILanguage.sql` 初始化 `Page.Home`、`Page.LogDashboard`、`Page.Log`、`Page.Login`。重复执行只补缺失项。四个模块的前端回退文案位于 `web/shared/i18n/homeLogs.ts`。

未登录时，登录页默认中文，可在当前页面切换中文、英文和阿语。此时使用本地文案，刷新后恢复中文。登录后以接口返回的用户语言为准，加载公共资源。登录页语言选择不修改账号偏好和系统默认语言。

日志概览按显示语言渲染指标、星期、图例和提示。图表跳转保留原始应用编码、筛选值和时间范围。日志查询和详情翻译字段标题及已知操作名称，保留日志正文和业务数据。编辑资源时保留原文中的占位符。

## 存储桶、文件夹和文件管理

在 LinkWinBase 执行 `doc/sql/FileAdminUILanguage.sql` 初始化 `Page.Bucket`、`Page.FileArea`、`Page.File` 三个公共前端模块。脚本只补缺失资源，前端回退文案位于 `web/shared/i18n/fileAdmin.ts`。三个页面共用部分字段和校验文案，建议一起部署。维护译文时保留 `{name}`、`{label}` 和 `{max}` 占位符。

存储类型只翻译显示名称，接口仍使用 `Local`、`Aliyun` 和 `Tencent`。文件名、存储桶名称、域名、应用和归属信息保持原值。下载接口提供错误信息时优先显示原消息，缺失时使用本地化提示。

## 系统参数和公司主体

在 LinkWinBase 执行 `doc/sql/ParameterCompanyUILanguage.sql` 初始化 `Page.Parameter` 和 `Page.Company` 公共前端文案。脚本只补缺失项，本地回退文案位于 `web/shared/i18n/parameterCompany.ts`。

公司主体通过通用列表和表单按字段名查找译文。公司名称、英文名称、参数名称和参数值均按原始数据展示。已有公司配置的库执行 [MigrateBascCompany.sql](../sql/MigrateBascCompany.sql) 迁移字段文案及接口模板示例。系统参数的公共应用仍使用 ID 0，内置参数的编辑和删除限制保持不变。

## 语言配置、语言模块和翻译维护

在 LinkWinBase 执行 `doc/sql/LanguageAdminUILanguage.sql`，为 `Page.Language`、`Page.LangArea`、`Page.LangItem` 初始化公共前端资源（AppsId = 0，AreaType = 1）。重复执行只补缺失项，保留已有译文。

页面优先使用语言资源，缺失时使用 `web/shared/i18n/languageAdmin.ts` 中的本地文案。编辑译文时保留原文中的 `{name}`、`{type}`、`{app}` 等占位符。切换界面语言不改变模块名称、文本编码或中文原文。各语言输入框按所维护语言的书写方向显示。

## 组织部门、员工管理和在线用户

在 LinkWinBase 执行 [OrganizationUILanguage.sql](../sql/OrganizationUILanguage.sql) 初始化 `Page.Department`、`Page.Employee` 和 `Page.Session`。脚本补充缺失的前端文案和译文，保留已维护的内容。前端回退文案位于 `web/shared/i18n/organization.ts`。

部门和员工页共用任职表单。部门类型、员工状态及任职类型按原数字编码显示译文。员工姓名和账号沿用接口原值。在线用户页按界面语言和浏览器时区显示会话时间。维护译文时保留 `{name}`、`{count}` 和 `{number}`。

## 用户管理和应用授权

在 LinkWinBase 执行 [UserAccessUILanguage.sql](../sql/UserAccessUILanguage.sql) 初始化公共前端模块 `Page.User` 和 `Page.AppsUser`。脚本仅补充缺失的界面文案，保留已有译文。前端回退文案见 `web/shared/i18n/userAccess.ts`。

用户表单与应用授权页共用应用管理员和日期标签。维护译文时保留已选数量的 `{count}` 和授权有效期的 `{start}`、`{end}`。账号、员工姓名与应用名称沿用接口数据。

## 应用管理与菜单管理页面

在 LinkWinBase 执行 `doc/sql/AppsUILanguage.sql`，初始化 `Page.AppsInfo` 和 `Page.AppsMenu`（AppsId=0，AreaType=1）。脚本只补缺失文案和译文，保留已维护的内容。页面优先使用数据库文案，缺失时使用 `web/shared/i18n/apps.ts` 的对应语言，通用操作沿用 Common 模块。

这两个模块维护界面文案。应用和菜单记录的名称仍分别使用 `Auth.AppsInfo` 和 `Auth.AppsMenu` 数据模块。

## 应用名称

1. 在 LinkWinBase 执行 [AppsInfoLanguage.sql](../sql/AppsInfoLanguage.sql)，初始化公共数据模块 Auth.AppsInfo（AppsId=0，AreaType=3）。脚本仅为未关联的应用创建名称，遇到未知应用或原文变化时回滚。切换期间暂停应用维护。
2. 部署新版 Base 和管理前端，核对各语言的应用列表、授权选项、系统标题及系统切换。名称按 NameLtId 关联，中文保存在 DefaultVal。新增和修改提交 names，中文必填。读取接口保留 appsName 作为当前语言的显示名称。登录后 Common.Menu.AppTitle 优先使用应用名称，历史日志保持原值。
3. 所有旧版 Base 实例下线且核验通过后，执行 [AppsInfoLanguageFinalize.sql](../sql/AppsInfoLanguageFinalize.sql)，将 NameLtId 改为非空并移除 AppsName。此后旧版服务无法直接运行。

## 验证

两个前端分别运行 npm run check 和 npm run test:e2e -- language-switch.spec.mjs。Base 另外运行 npm run test:e2e -- languages.spec.mjs language-areas.spec.mjs user-language.spec.mjs。使用已安装的 Edge 时可设置 PLAYWRIGHT_CHANNEL=msedge。浏览器用例模拟接口，验证语言切换、公共资源、深浅主题、窄屏、应用筛选、抽屉和阿文译文提交。

## 后台提示初始化

在 LinkWinBase 执行 [BackendMessages.sql](../sql/BackendMessages.sql)。脚本创建公共后台模块 Common.Error、Common.Permission 和 Common.Validation，补充缺少的原文及英、阿译文，不覆盖已维护的内容。部署新版 Base 和 Bzss 后，管理员可在语言维护的后台分组调整提示。

已登录请求沿用用户语言，未识别用户语言时采用系统默认语言。译文先按当前语言、系统默认语言、中文原文的顺序回退。找不到资源或读取失败时使用代码中的中文。长度模板必须保留数字占位符 `{0}`，例如 `长度不能超过 {0} 个字符`。错误码、HTTP 状态、字段名及跟踪编号保持原有含义。

本批覆盖标记了资源的业务异常、系统异常的通用提示和常见 FluentValidation 校验。直接返回的 401、403、模型绑定错误及尚未接入的业务专用提示仍沿用原处理。

## 缓存部署及刷新

1. 先在 LinkWinBase 执行 [LanguageCacheVersion.sql](../sql/LanguageCacheVersion.sql)，再部署 Base、Bzss。四张语言表的 CacheVersion 均由 SQL Server 自动维护，写入 SQL 不指定该列。两个服务的数据库账号均需能连接 LinkWinBase 并读取四张表。
2. [LanguageVersionSource](../../src/LinkWin.Repository/Localization/LanguageVersionSource.cs) 按需检查四表版本和行数，变化时读取模块和名称版本摘要。各实例在有请求时每 5 秒检查一次，提交成功后的本地读取或收到新的上游版本时会提前检查。回滚不发送失效通知。
3. [LanguageCache](../../src/LinkWin.Api.Shared/Services/LanguageCache.cs) 使用本机内存。配置、前端和后台资源缓存 30 分钟，业务名称缓存 10 分钟。配置变化更新全部依赖项，文案变化只补读变动模块，数据变化只补读对应名称。相同键的并发请求共享一次加载，失败可重试。批量名称保留一次查询，搜索条件直接查库。
4. /me 响应头 X-Language-Version 用于服务间同步。响应体 languageVersion 仅跟随配置、公共及所属应用前端模块、应用和菜单名称更新。已打开的客户端在下一次会话检查时刷新资源，服务端检查间隔不等于浏览器的刷新时限。数据库恢复或整体切库后重启实例以清空旧版本缓存。
