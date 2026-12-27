# AI 服务商和模型

基础系统的「AI 管理 → AI 服务商」维护连接。服务商编码和模型编码用于关联历史数据，创建后固定。服务商可以对应多个模型。模型通过 ProviderId 关联服务商，方案通过 ModelCode 关联模型。历史识别记录和费用记录保留调用时的服务商编码和模型名。

## 部署

1. 新环境先按原顺序初始化 OcrAi.sql、OcrAiProfile.sql 等基础表。在 LinkWinBase 执行 OcrAiMenus.sql 注册菜单和功能权限。按角色授予查询、新增、编辑权限。测试连接使用编辑权限。
2. 升级前等待在途任务结束，暂停旧版本接单。在服务器端配置迁移所用的 Ai:Providers:Bailian:BaseUrl 和 Ai:Providers:Bailian:ApiKey。地址须为 HTTPS 且以斜线结尾。仅首次迁移读取这两项。
3. 在 src/LinkWin.Api.Docs 目录，以运行 Docs 的同一账号和环境运行 dotnet run --no-launch-profile -- --migrate-ai-provider。脚本需要仓库 doc/sql/OcrAiProvider.sql，不能直接用 SQL 编辑器填入明文密钥。脚本只初始化旧版 Bailian，存在其他未映射服务商时事务回滚。
4. 迁移后使用 dotnet run --no-launch-profile -- --verify-ai-provider 检查原 BillVision 的路由、解密和管理查询。此检查要求原服务商和模型均已启用，不请求外部服务。确认后可清理旧配置。
5. 服务端使用 ASP.NET Core Data Protection 和应用名 LinkWin.Api.Docs。备份数据库时另行保管密钥环和相应系统账号的解密凭据。多实例共享受保护的密钥环。丢失密钥环后需要在服务商编辑页重新输入密钥。

## 使用

服务地址填写兼容接口的根路径，不含 chat/completions、查询参数或凭据。服务只直连公网 HTTPS 地址，不跟随跳转。测试连接只请求 GET models，返回模型列表不代表指定模型具备视觉识别能力。部分服务不支持该接口。

密钥输入框留空时沿用已存密钥，更换地址时重新输入。仅在可信的服务商端点使用有授权的密钥。服务商配置和模型参数在下次调用读取。有在途任务时请等任务完成后再修改。停用服务商后关联的模型不能执行新识别。

模型温度范围为 0 到 2，最多两位小数。输出上限按实际模型能力填写。勾选关闭深度思考时发送 enable_thinking=false。扩展参数采用 JSON 对象，例如 `{"top_p":0.9}`。不要在扩展参数、备注或 URL 中保存凭据。
