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

## 第四批 · 选项类别

LinkWinBzss.dbo.tb_Basc_OptionKind 使用 NameLtId（可空 int）关联 LinkWinBase.dbo.tb_Basc_LangText.Id，排序字段为 SortIndex。前置条件为业务库已完成上述列调整，两个库位于同一 SQL Server 实例，并且 Bzss 连接对公共语言表具有读写权限、可读取应用信息。

在 LinkWinBase 执行 [OptionKindLanguage.sql](../sql/OptionKindLanguage.sql) 初始化 BZSS 下的 Basc.OptionKind 数据模块。脚本仅回填未关联的 SuppType 和 FeeUnit，保留已关联名称。其余未关联类别显示编码，首次编辑保存时建立关联。同步发布 Bzss 接口和前端。

/bzss/api/basc/option-kinds 的新增、编辑提交 kindCode、names、sortIndex 和 remark。names 按语言编码传值，zh 必填，其他语言未提交时保持不变，传 null 清空。列表和详情返回 nameLtId、names 和 displayName。文本编码为 Name.{类别主键}，由服务端管理。删除前检查未删除的选项项目，类别与文本在同一事务内软删除。tb_Basc_OptionItem 名称字段保持原样。

在 web/LinkWinBzss 下运行 npm run test:e2e -- workspace.spec.mjs --grep 选项类别，验证多语言编辑、列表更新、项目归属与筛选保留。

## 验证

两个前端分别运行 npm run check 和 npm run test:e2e -- language-switch.spec.mjs。Base 另外运行 npm run test:e2e -- languages.spec.mjs language-areas.spec.mjs user-language.spec.mjs。使用已安装的 Edge 时可设置 PLAYWRIGHT_CHANNEL=msedge。浏览器用例模拟接口，验证语言切换、公共资源、深浅主题、窄屏、应用筛选、抽屉和阿文译文提交。
