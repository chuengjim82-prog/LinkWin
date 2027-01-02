# 前端中文文案扫描

从任一前端目录运行 `npm run check:i18n -- --report` 可重新生成本页及 [逐项明细 CSV](FrontendI18n.csv)。默认命令仅统计，不修改源码或阻断构建。

## 结果概览

| 范围 | 文件 | 注册页 | 直接文案涉及注册页 | 直接文案 | 配置待核 | 逻辑待核 | 合计 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 管理端 | 356 | 38 | 4 | 312 | 154 | 150 | 616 |
| 业务端 | 339 | 27 | 1 | 30 | 252 | 31 | 313 |
| 共享代码 | 104 | 0 | 0 | 2 | 0 | 38 | 40 |
| 总计 | 799 | 65 | 5 | 344 | 406 | 219 | 969 |

每个命中的字符串、模板或 JSX 文本节点计一次。同一文案出现多次会重复计数，拼接的片段也可能属于同一条消息。共有 **232** 种不同的直接文案片段。数量不能直接换算为要新增的翻译键。

- **直接文案**包括按钮、正文、标签、提示、校验参数等优先复核项。实际可见性与权限、数据和触发条件有关。
- **配置待核**包括资源定义、表单与列配置等。通用组件可能根据路由和字段键覆盖中文默认值，先核对映射再决定是否修改。
- **逻辑待核**包括状态映射、异常、常量等，需跟踪到使用位置。部分只用于业务判断或日志。

## 建议优先复核的页面

| 应用 | 页面 | 直接文案 | 涉及最多的文件 | 示例 |
| --- | --- | ---: | --- | --- |
| 管理端 | 功能角色 | 67 | [GrantDrawer.tsx L112](../../web/LinkWinBase/src/pages/Auth/CrudRolePage/GrantDrawer.tsx#L112) | 核对并保存 |
| 管理端 | 数据角色 | 64 | [GrantDrawer.tsx L188](../../web/LinkWinBase/src/pages/Auth/DataRolePage/GrantDrawer.tsx#L188) | · 数据授权 |
| 管理端 | 用户管理 | 45 | [PermissionDrawer.tsx L64](../../web/LinkWinBase/src/pages/Auth/UserPage/PermissionDrawer.tsx#L64) | 功能、角色或接口路径 |
| 业务端 | 业务收支定义 | 26 | [DesktopTable.tsx L23](../../web/LinkWinBzss/src/pages/Finis/FeeItemXPage/DesktopTable.tsx#L23) | 基础服务 |
| 管理端 | 单据编码 | 22 | [DesktopTable.tsx L11](../../web/LinkWinBase/src/pages/Basc/CodexPage/DesktopTable.tsx#L11) | 日期格式 |

## 注册页面以外的重点文件

| 应用 | 文件 | 直接文案 | 主要类别 |
| --- | --- | ---: | --- |
| 管理端 | [resources/forms/auth.ts](../../web/LinkWinBase/src/resources/forms/auth.ts#L55) | 47 | 校验提示 |
| 管理端 | [pages/Crud/PermissionCheck.tsx](../../web/LinkWinBase/src/pages/Crud/PermissionCheck.tsx#L37) | 14 | 标题与标签 |
| 管理端 | [resources/forms/Basc/Codex.ts](../../web/LinkWinBase/src/resources/forms/Basc/Codex.ts#L5) | 10 | 标题与标签 |
| 管理端 | [resources/forms/unit.ts](../../web/LinkWinBase/src/resources/forms/unit.ts#L29) | 8 | 校验提示 |
| 管理端 | [components/RemoteEntitySelect.tsx](../../web/LinkWinBase/src/components/RemoteEntitySelect.tsx#L291) | 7 | 页面正文 |
| 管理端 | [resources/formValues.ts](../../web/LinkWinBase/src/resources/formValues.ts#L14) | 6 | 校验提示 |
| 管理端 | [feedback/errorNotice.ts](../../web/LinkWinBase/src/feedback/errorNotice.ts#L37) | 3 | 消息与确认 |
| 管理端 | [pages/Crud/CrudRelationSelect.tsx](../../web/LinkWinBase/src/pages/Crud/CrudRelationSelect.tsx#L58) | 3 | 页面正文 |
| 管理端 | [resources/forms/Basc/Company.ts](../../web/LinkWinBase/src/resources/forms/Basc/Company.ts#L33) | 3 | 校验提示 |
| 业务端 | [errorNotice.ts](../../web/LinkWinBzss/src/errorNotice.ts#L37) | 3 | 消息与确认 |

## 注册页按模块汇总

| 应用 | 模块 | 页面数 | 直接文案 | 配置待核 | 逻辑待核 | 合计 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 管理端 | Auth | 11 | 176 | 0 | 56 | 232 |
| 管理端 | Basc | 9 | 22 | 22 | 0 | 44 |
| 管理端 | File | 3 | 0 | 0 | 1 | 1 |
| 管理端 | Logs | 5 | 0 | 0 | 0 | 0 |
| 管理端 | OcrAi | 6 | 0 | 0 | 0 | 0 |
| 管理端 | Msg | 1 | 0 | 0 | 0 | 0 |
| 管理端 | Jobs | 3 | 0 | 0 | 0 | 0 |
| 业务端 | Basc | 5 | 0 | 11 | 0 | 11 |
| 业务端 | Base | 13 | 0 | 69 | 2 | 71 |
| 业务端 | Finis | 2 | 26 | 9 | 0 | 35 |
| 业务端 | FinsCg | 3 | 0 | 0 | 2 | 2 |
| 业务端 | FinsXs | 3 | 0 | 0 | 2 | 2 |
| 业务端 | Order | 1 | 0 | 0 | 7 | 7 |

## 按代码位置统计

每个位置只计一次。注册页按页面目录归属，跨页组件、接口与资源定义单列，不重复分摊给引用页。零命中不代表该页所有交互均已翻译。

### 管理端 · LinkWinBase

| 页面或目录 | 路由 | 直接文案 | 配置待核 | 逻辑待核 | 合计 |
| --- | --- | ---: | ---: | ---: | ---: |
| 功能角色 | /auth/crud-role | 67 | 0 | 26 | 93 |
| 数据角色 | /auth/data-role | 64 | 0 | 17 | 81 |
| 用户管理 | /auth/user | 45 | 0 | 13 | 58 |
| 单据编码 | /basc/codex | 22 | 0 | 0 | 22 |
| 公司主体 | /basc/company | 0 | 10 | 0 | 10 |
| 国家信息 | /basc/country | 0 | 5 | 0 | 5 |
| 币种列表 | /basc/currency | 0 | 4 | 0 | 4 |
| 城市信息 | /basc/city | 0 | 3 | 0 | 3 |
| 文件列表 | /file/file | 0 | 0 | 1 | 1 |
| 应用授权 | /auth/app-access | 0 | 0 | 0 | 0 |
| 应用管理 | /auth/apps-info | 0 | 0 | 0 | 0 |
| 菜单管理 | /auth/apps-menu | 0 | 0 | 0 | 0 |
| 功能列表 | /auth/crud-info | 0 | 0 | 0 | 0 |
| 数据资源 | /auth/data-info | 0 | 0 | 0 | 0 |
| 组织部门 | /auth/department | 0 | 0 | 0 | 0 |
| 员工管理 | /auth/employee | 0 | 0 | 0 | 0 |
| 在线用户 | /auth/session | 0 | 0 | 0 | 0 |
| 语言维护 | /basc/lang-item | 0 | 0 | 0 | 0 |
| 语言配置 | /basc/language | 0 | 0 | 0 | 0 |
| 选项管理 | /basc/option | 0 | 0 | 0 | 0 |
| 系统参数 | /basc/parameter | 0 | 0 | 0 | 0 |
| 文件夹 | /file/area | 0 | 0 | 0 | 0 |
| 存储桶 | /file/bucket | 0 | 0 | 0 | 0 |
| 后台任务管理 | /jobs/bg-service | 0 | 0 | 0 | 0 |
| 任务执行日志 | /jobs/job-run | 0 | 0 | 0 | 0 |
| MASAR查询日志 | /jobs/order-masar | 0 | 0 | 0 | 0 |
| 访问日志 | /logs/access | 0 | 0 | 0 | 0 |
| 数据变更 | /logs/data-change | 0 | 0 | 0 | 0 |
| 异常日志 | /logs/exception | 0 | 0 | 0 | 0 |
| 登录日志 | /logs/login | 0 | 0 | 0 | 0 |
| 操作日志 | /logs/operation | 0 | 0 | 0 | 0 |
| 消息管理 | /msg/manage | 0 | 0 | 0 | 0 |
| AI 模型管理 | /ocrai/ai-model | 0 | 0 | 0 | 0 |
| AI模型价格 | /ocrai/ai-model-price | 0 | 0 | 0 | 0 |
| AI 服务商 | /ocrai/ai-provider | 0 | 0 | 0 | 0 |
| AI 费用统计 | /ocrai/ai-usage | 0 | 0 | 0 | 0 |
| 识别方案管理 | /ocrai/profile | 0 | 0 | 0 | 0 |
| AI识别记录 | /ocrai/recognition | 0 | 0 | 0 | 0 |
| resources | — | 76 | 128 | 4 | 208 |
| pages/Crud | — | 23 | 3 | 56 | 82 |
| components | — | 9 | 0 | 9 | 18 |
| feedback | — | 3 | 0 | 1 | 4 |
| api | — | 2 | 0 | 8 | 10 |
| store | — | 1 | 0 | 0 | 1 |
| auth | — | 0 | 0 | 7 | 7 |
| pages/Home | — | 0 | 0 | 3 | 3 |
| 应用入口 | — | 0 | 1 | 2 | 3 |
| router | — | 0 | 0 | 2 | 2 |
| components/OcrAi | — | 0 | 0 | 1 | 1 |

### 业务端 · LinkWinBzss

| 页面或目录 | 路由 | 直接文案 | 配置待核 | 逻辑待核 | 合计 |
| --- | --- | ---: | ---: | ---: | ---: |
| 业务收支定义 | /finis/fee-item-x | 26 | 0 | 0 | 26 |
| 客户信息 | /base/customer | 0 | 27 | 0 | 27 |
| 供应商信息 | /base/supplier | 0 | 23 | 0 | 23 |
| 业务附件定义 | /base/serv5-attn | 0 | 19 | 0 | 19 |
| 城市信息 | /basc/city | 0 | 11 | 0 | 11 |
| 收支项目 | /finis/fee-item | 0 | 9 | 0 | 9 |
| 海运订单管理 | /order/sea-order | 0 | 0 | 7 | 7 |
| 采购报价 | /finscg/bj-info | 0 | 0 | 2 | 2 |
| 销售报价 | /finsxs/bj-info | 0 | 0 | 2 | 2 |
| 产品服务附件 | /base/serv4-item-attn | 0 | 0 | 1 | 1 |
| 产品服务费用 | /base/serv4-item-cost | 0 | 0 | 1 | 1 |
| 公司主体 | /basc/company | 0 | 0 | 0 | 0 |
| 国家信息 | /basc/country | 0 | 0 | 0 | 0 |
| 币种列表 | /basc/currency | 0 | 0 | 0 | 0 |
| 选项管理 | /basc/option | 0 | 0 | 0 | 0 |
| 清关授权码 | /base/consignee-no | 0 | 0 | 0 | 0 |
| 提单收件人 | /base/consignee | 0 | 0 | 0 | 0 |
| 客户收货地址 | /base/cs-receiver | 0 | 0 | 0 | 0 |
| 清关口岸 | /base/cust-port | 0 | 0 | 0 | 0 |
| 派送路线 | /base/dlv-route | 0 | 0 | 0 | 0 |
| 卸货港口 | /base/pod-port | 0 | 0 | 0 | 0 |
| 业务状态定义 | /base/serv6-status | 0 | 0 | 0 | 0 |
| 业务服务定义 | /base/services | 0 | 0 | 0 | 0 |
| 采购报价模板 | /finscg/bj-tpl-info | 0 | 0 | 0 | 0 |
| 应付确认 | /finscg/payable | 0 | 0 | 0 | 0 |
| 销售报价模板 | /finsxs/bj-tpl-info | 0 | 0 | 0 | 0 |
| 应收确认 | /finsxs/receivable | 0 | 0 | 0 | 0 |
| 应用入口 | — | 4 | 1 | 6 | 11 |
| resources.ts | — | 0 | 161 | 2 | 163 |
| api | — | 0 | 0 | 7 | 7 |
| components/Resource | — | 0 | 1 | 3 | 4 |

### 共享代码 · shared

| 页面或目录 | 路由 | 直接文案 | 配置待核 | 逻辑待核 | 合计 |
| --- | --- | ---: | ---: | ---: | ---: |
| components/icons | — | 1 | 0 | 4 | 5 |
| components | — | 1 | 0 | 0 | 1 |
| 应用入口 | — | 0 | 0 | 32 | 32 |
| hooks | — | 0 | 0 | 2 | 2 |

## 统计边界

扫描两个应用的 src、各自入口 HTML 的静态标题以及 web/shared 中的脚本和 CSS content。按 TypeScript 语法树提取含汉字的文本，忽略注释、类型、测试、模拟数据目录、组件展示示例、常见翻译调用和三语字典。businessPages.json 只提供页面名称和路由。

CSV 的行、列从 1 开始，模板表达式以 {…} 表示。静态检查无法确认所有动态拼接、间接翻译、接口返回文本或实际页面展示。复核时建议切换英语、阿语，覆盖桌面与手机、空状态、校验和错误分支。
