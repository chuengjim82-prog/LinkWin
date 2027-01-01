# LinkWin.Api.Docs

本机开发运行 `dotnet run --project src/LinkWin.Api.Docs`，默认端口 6601。旧 Auth 已合并到 Base，勿同时启动占用 6601 的旧进程。开发环境可访问 [Swagger](http://localhost:6601/swagger)，健康检查为 `/health`。网关加载新版配置后使用 `/docs/api/doc/recognition`。

## 识别方案及数据库升级

### 识别队列与密钥

已有库在排空任务后执行 [OcrAiQueueHost.sql](../sql/OcrAiQueueHost.sql)，然后更新所有连接该库的 Docs 实例，包括本机调试实例。旧版本会忽略队列来源。新建库已包含此字段。

SQL Server 在插入时用 `HOST_NAME()` 写入 `QueueHost`，领取及超时接管均按相同值筛选。该值仅用于分流，不能作为权限依据。不同机器默认相互隔离。若同机的多个应用池使用独立密钥环，请为各自的 Docs 数据库连接设置不同且稳定的 `Workstation ID`。切换主机或更改该标识前先排空任务。

同一队列的进程必须能在重启后读取原 Data Protection 密钥环。队列分流不会同步服务商密钥。若不同环境的服务商配置也需要独立管理，使用独立的 Docs 库。`InputProtection` 表示任务附件无法解密，修复后从原附件重新识别。`ProviderKeyUnavailable` 表示当前实例无法打开服务商凭据，需检查密钥环，避免用其他环境的密钥覆盖原配置。

现有环境先暂停入队、排空任务并备份。确保已运行 OcrAi.sql，在 LinkWinDocs 依次执行 [OcrAiInt.sql](../sql/OcrAiInt.sql) 和 [OcrAiProfile.sql](../sql/OcrAiProfile.sql)，在 LinkWinBase 执行 [OcrAiMenus.sql](../sql/OcrAiMenus.sql)。新环境先按下节建库。三个数据库在同一 SQL Server 实例，Docs 读取 LinkWinBase 的语言数据，发布方案需要写入语言文本及译文权限。同步更新 Docs、Bzss 和两个前端。普通角色按需授权。

- Docs 表中 ID 和单次 TotalTokens 为 int。外部业务与附件 ID 必须在 1 至 2147483647 范围内，汇总用宽整数。迁移会检查数值、自增序列、在途任务和记录数。若需恢复旧列类型，在维护窗口将 OcrAiInt.sql 的 @wide 改为 1 执行，并同步回退相关二进制。此操作保留新增方案与历史版本。
- [业务附件定义](Serv5Attn.md)维护识别开关和分类。Bzss 按订单快照 ServAttnId 关联 tb_Base_Serv5Attn，要求附件适用、编码匹配、定义有效且开启提取，才返回 OcrAction。接口的 NeExtract 反映当前识别配置，数据库保留建单时的原值，旧订单也可启用后来配置的方案。Docs 通过订单详情核对来源应用、订单附件 ID、文件 ID 和上传标记。缺少有效分类时不提供方案，禁止新建和重试识别，旧结果仍按原文件关联核验。AttnType 约束输出类型，ActionCode 为已注册的 BL 或 Invoice 处理器。其他类型可使用分类与附件编码相同、ActionCode 为空的通用 JSON 方案，需单独接入业务表单。
- AI 管理 → 识别方案管理可配置三语名称、模型、补充提示词、规则和优先级。每个分类一个启用的默认方案，其 MatchRule 为 {}。专项方案可配置 {"CarrierCode":["MSC"],"Keywords":["MSC MEDITERRANEAN"],"MatchMode":"Any"}，MatchMode 支持 Any 或 All。先按已保存提单的船公司编码匹配，再用本地 pdftotext 读取 PDF 前两页文本匹配。可通过 Ai__PdfText 设置程序路径。各级选最高优先级，同级最高分冲突、图片、无文本或工具不可用时使用默认方案，不发起额外 AI 分类。
- 重新识别可手选方案。GET /api/doc/recognition/profiles 使用 businessId、attachmentId 和 formFileId 验证来源，只返回可用方案编码、版本和名称。创建任务的可选 profileCode 只在当前分类内生效。入队记录保存 ProfileId、ProfileCode、ProfileVersion、MatchType、MatchResult。已排队任务继续使用原版本。
- OcrCheckRule 支持 {"Required":["InvoiceNo"],"MaxLength":{"ExporterName":200},"DecimalPlaces":{"TtlAmount":4}}，作用于单据头，产生核对警告。程序保留固定的结构、安全限制及分柜专项校验。每次编辑最新版本都会生成新版本。恢复旧配置时将其内容复制到最新版本后发布。默认方案不能停用或转换为专项方案。

### 提单自动发现船司

提单任务成功写回后，Docs 复核其状态、类型及有效性。识别结果需包含提单号和可用的 CarrierName。系统对船司名称做大小写、空格、标点和常用公司后缀归一化，与最新方案（含停用及待审核）的船司编码、关键词和方案编码去重。自动发现只为 BL 分类建立草稿，不修改船司基础资料。

新方案继承通用 BL 的模型、补充提示词及校验规则，使用识别到的名称作为候选关键词。系统生成三语名称，备注保留来源任务 ID。进入 AI 管理 → 识别方案管理，核对待审核方案的名称、关键词、船司编码及提示词后启用。未启用的方案不会参与匹配或出现在订单重新识别菜单中。

建档失败只记警告，不重试模型。需要补录时，在 Docs 运行目录执行 `dotnet LinkWin.Api.Docs.dll --discover-carrier 13`（将 13 换为已成功的任务 ID）。此命令只读取当前环境的持久化识别结果和方案，命中已有记录或不符合条件时返回 CreatedProfileId=0。

## 配置

- [建表脚本](../sql/DocumentRecognition.sql) 供新环境在 LinkWinDocs 空库执行，再运行 [OcrAi.sql](../sql/OcrAi.sql) 初始化模型和价格。已有 tb_Doc_Recognition 的环境停用旧版 Docs 后直接运行 OcrAi.sql，原表原地改名并保留识别记录。使用 sqlcmd 时启用 UTF-8 和带引号的标识符。
- 通过本机 User Secrets 或部署环境变量提供 `Db__Docs`、`Jwt__Issuer`、`Jwt__Audience`、`Jwt__SecretKey`。JWT 配置须与同环境 Base 一致。日志库默认沿用 Docs 实例和账号连接 LinkWinLogs，也可单独设置 `Db__Logs`。
- 配置 `Sso:BaseUrl` 和 `Sources:Order:BaseUrl` 指向可信的 Base 和 Bzss 服务。服务会转发当前登录令牌。跨主机部署时使用 HTTPS。
- 网关的跨域白名单和直接调用 Docs 的 `Cors:AllowedOrigins` 分开配置。

## 识别任务接口

请求使用 Bearer 登录令牌。服务从签名声明读取 app_id、sub 和 app。查询限定应用及创建人，读取和入队前通过 Bzss 海运订单详情复核当前附件。当前来源适配器支持 BZSS 的 Order。接入其他应用需配置对应来源、业务授权和附件校验，Bzss 本身限制应用身份。

`POST /api/doc/recognition` 提交已上传的附件，返回任务 ID。请求重发沿用同一 requestId。attnType 由服务从订单附件读取。

```json
{
  "requestId": "b0907b54-3a9e-44e4-97c1-3c0d15361901",
  "sourceType": "Order",
  "businessId": 10001,
  "attachmentId": 301,
  "formFileId": 8001
}
```

- `GET /api/doc/recognition/{id}` 获取任务。
- `GET /api/doc/recognition/latest?sourceType=Order&businessId=10001&attachmentId=301` 获取本人最新任务。
- `POST /api/doc/recognition/{id}/retry?requestId={新UUID}` 从失败任务创建新任务。
- `POST /api/doc/recognition/{id}/apply` 在订单保存成功后提交采用回执。请求包含保存前的 previousVersion、提单字段名数组 bill、货柜数组 containers（每项含 number 和字段名数组 fields）。Docs 复核当前用户、来源及附件，检查订单版本变化，从 Bzss 回读允许记录的已保存字段。重复提交已采用任务不会改写首次快照。

状态 0 排队、1 处理中、2 识别成功、3 失败、4 已采用。失效时间独立记录。同一应用的同一业务附件最多一个在途任务。更换文件后重新入队会尝试使旧在途任务失效。

## 模型与附件

### IIS 临时目录

PDF 方案匹配、文字提取和转图共用同一套临时目录配置。建议将 Docs 应用池环境变量
`Ai__PdfTempDirectory` 设为独立的非公开目录（例如 `D:\LinkWinData\DocsTemp`），
只给实际 Docs 应用池账号该目录的修改权限，允许创建、读取和删除。修改配置后回收应用池。
未配置时先使用系统 TEMP，创建子目录失败时改用 Docs 发布目录下的 `App_Data\PdfTemp`。
显式配置不可用时返回 `PdfWorkspaceUnavailable`，检查磁盘空间和权限。
每次处理使用独立子目录，结束后清理。清理失败会写错误日志，需及时处理残留单据。

### Windows x64 发布 PDF 工具

首次在新工作区发布前，用 PowerShell 7 在仓库根目录运行
`./scripts/PrepareDocsPoppler.ps1`。离线可加 `-Archive <Release-26.09.0-0.zip 的路径>`。
脚本校验固定版本的 SHA-256，并将两个程序、运行库和字符映射放在
`artifacts/poppler`。此目录不入库。之后 Visual Studio 和 dotnet publish 会复制到
`tools/poppler`。构建机也可传入 `-p:DocsPopplerRoot=<包含 Library 和 share 的目录>`。

部署时保留目录结构，应用池需要对工具目录有读取和执行权限。默认优先使用
`tools/poppler/Library/bin/pdftoppm.exe` 和同目录的 `pdftotext.exe`。
若配置过 `Ai__PdfRenderer` 或 `Ai__PdfText` 的自定义完整路径，优先使用该路径。
Windows 上指定的转图工具不能启动时，Docs 会尝试随包的 `pdftoppm.exe` 一次。
已启动后发生的 PDF 内容错误不会触发第二次转图。
回收 Docs 应用池后再重新识别。工具启动失败时查看 Docs 日志中的程序路径和系统错误码。

已接入 BL 和 Invoice 识别。Docs 使用当前请求的用户令牌向 File 读取已核对的附件，使用 ASP.NET Core Data Protection 加密，连同服务商、模型和提示词版本一起入队，不保存登录令牌。后台领取后将 PDF 在本机转为图像，连同提取指令发送给配置的视觉模型。结果和校验信息作为普通业务 JSON 留在 LinkWinDocs，请控制数据库访问权限。任务完成、最终失败或由仓储标记失效后清空 InputPayload。

- OcrAi.sql 会为旧库补齐加密输入字段。
- 安装 Poppler，配置 `Ai__PdfRenderer` 为 pdftoppm 可执行文件路径。默认从 PATH 查找。支持 PDF、JPEG、PNG，原件上限 16 MiB，PDF 至多 8 页，渲染图总量至多 16 MiB，单图至多 7 MiB。多实例需要共享并保护 Data Protection 密钥环，应用名统一为 LinkWin.Api.Docs。
- 服务商配置在 `Ai:Providers`。生产密钥通过环境变量 `Ai__Providers__Bailian__ApiKey` 注入，开发使用 User Secrets。兼容接口 BaseUrl 使用 HTTPS，以斜线结尾。配置节点名与密钥一一对应。不要原地更换服务商的目标域名，应新建服务商节点并单独配置密钥。
- 模型配置在 `tb_OcrAi_AiModel`。例如添加 Code 为 SecondVision 的记录，指定 Provider、ModelName 和 Currency，并在价格表维护阶梯。在识别方案中将 ModelCode 调整为 SecondVision。仅新任务使用新模型。旧任务完成前应保留原服务商和提示词版本。默认不跨服务商自动切换。
- 同协议视觉模型可复用 OpenAiVisionProvider，其他协议实现 IVisionProvider 并在 Program 注册。增加单据类型时实现 IDocumentSchema，定义提取提示、返回字段及校验，注册处理器并建立方案。
- 后台任务默认每 5 秒检查队列，每批至多 2 个。租约 240 秒，单次处理超时 180 秒。超时、网络错误、408、429、5xx 最多共尝试 3 次，重试可能产生额外费用。关闭后台消费可配置 `BackgroundJobs__Recognition__Enabled=false`，关闭时仍可入队。
- Statusi=2 表示完成解析，回填前需检查 Validation.Warnings。Validation.Computed 记录由分柜数据计算的合计。冲突的合计会置空，Validation.Conflicts 保留原值和计算值。缺失分柜数据不会平摊。

### 海运订单提单和商业发票回填

升级 Bzss 和 Docs 后，在 LinkWinBzss 执行 [WaybillConsignee.sql](../sql/WaybillConsignee.sql)。如果有提单地址或税号与档案不一致，脚本会中止，请先核实差异。提单只保留 ConsigneeId 和 ConsigneeName。识别结果中的 ConsigneeAddress、VatNo 仅用于创建收件人档案，分别对应 Address、CustVatNo。

BL 识别完成时刷新有效收件人列表，按 NameEn 比较（忽略大小写及多余空白）。唯一同名记录填入收货主体候选，重名需手选。未匹配时核对窗口允许补充编码、本地名称、国家并通过既有收件人新增接口立即建档。地址限 100 字，VAT 限 50 字。取消提单回填不会删除已保存的档案。

LinkWinBzss 编辑已有订单时，订单级 BL 和 Invoice 附件上传并保存成功后自动通过网关 /docs 请求识别，当前配置会把对应附件页面发给百炼，重新识别可能再次计费。已有附件可点「智能识别」查询本人任务。未找到任务时发起识别。其他附件及通用 NeExtract 配置保持原样。

发票使用独立的 InvoiceSchema。发票方案默认复用 BillVision 模型，允许单独换模型。每个附件应为一张商业发票，支持 PDF、PNG、JPEG。提示词要求排除形式发票、包含多张发票的文件和非发票。InvoiceNo 保留前导零，InvoiceDate 使用 yyyy-MM-dd，Currency 使用三字母编码，TtlAmount 以十进制字符串返回，最多四位小数。另提取 ExporterName。发票核对窗口只修改选中的发票字段，保存后的回执使用 invoice 字段名数组，bill、containers 传空数组。发票不更新商品或备注。

从 `invoice-2` 起，`Invoice.ExporterName` 取出口商全称，未列明出口商时仅取明确的卖方全称。缺失或超过 200 字时提示人工核对。前端读取历史识别结果时也支持旧键 `Exporter`，保存和回执统一使用 `ExporterName`。核对时与当前提单发货人比较，原值默认保留。详见[订单提交校验](SeaOrders.md)。

点击「核对结果」对照原件，已有值默认保留，按柜号合并，保留原柜 ID 和商品关联。港口原文和装船日期仅供核对。提单和发票点击「确认填入并保存」后将勾选项合并到订单，立即保存整单修改，不提交审核。保存成功后发送回执并刷新订单。保存失败时保留本次修改，可用「保存修改」重试。采用状态记录在 Docs，不改变业务附件 IsExtract 标志。回执失败提示用户，订单保存不回滚。

删除或替换附件后旧结果无法通过来源校验。尚未接入删除通知，先前入队的快照仍可能执行。部署前需按环境核对功能权限和订单数据权限。

## 调用量与费用

- tb_OcrAi_Recognition 保存任务与入队时选用的模型。tb_OcrAi_AiModel 按 Code 选择模型，IsEnabled 为 0 会停止该模型调用。变更模型时请新增记录并切换路由。Provider 对应服务端配置，密钥和地址不存入业务表。
- tb_OcrAi_AiModelPrice 按单次输入量选择可覆盖该请求的最小 MaxInputTokens，单位为每百万 Token。初始化参考[百炼北京实时调用价格](https://help.aliyun.com/zh/model-studio/model-pricing)，32K、128K、256K 分别按 32768、131072、262144 处理。调价仅影响后续调用。
- tb_OcrAi_AiUsage 记录每个任务的各次模型调用。调用前预登记，结束时快照保存 Token、单价和金额。IsSuccess 为 NULL 的记录需要核对，模型返回成功后单据解析仍有可能失败。TotalAmount 是按标价估算的金额，不含免费额度、缓存折扣和优惠。缺少用量或超出配置价格档时总金额为 NULL。禁止跨币种合计。
- [月度用量查询](../sql/OcrAiUsageReport.sql) 按 UTC 月份、应用、模型和单据类型汇总，金额未知的调用单独计数。

## Base 管理后台

先在 LinkWinDocs 执行 OcrAi.sql（包括价格版本字段），再在 LinkWinBase 执行 [OcrAiMenus.sql](../sql/OcrAiMenus.sql)。此脚本依赖 MenuSeed.sql，新增三语菜单和功能定义，不自动向普通角色授予权限。发布 Docs、Base、网关与 LinkWinBase 前端，重新加载登录菜单。管理路由使用 BASE 令牌，服务端由 Base 按接口模板校验功能权限。

| 页面 | 路径 | 可见范围 |
| --- | --- | --- |
| AI 模型管理 | /ocrai/ai-model | 维护模型编码、服务商、名称、币种和启停。已保存的编码和币种不可更改。 |
| AI模型价格 | /ocrai/ai-model-price | 维护价格上限及每百万 Token 的输入、输出单价。已完成调用的快照不变。 |
| 识别方案管理 | /ocrai/profile | 查看历史版本及发布新版本，设置匹配和校验规则。 |
| AI识别记录 | /ocrai/recognition | 按应用、状态、关键字查询跨应用任务。详情含提单等业务数据，仅授权有跨应用查看权限的人员。 |
| AI 费用统计 | /ocrai/ai-usage | 按 UTC 月份、应用及关键字查看跨应用调用明细，按币种汇总，未定价调用单独统计。 |

模型列表的服务商只取自 Docs 受信配置。新任务按启用方案的 ModelCode 选择模型。价格和模型编辑都校验并发版本。
