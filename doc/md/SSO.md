# LinkWin 双系统登录

## 部署顺序

1. 在 Base 使用的 LinkWinBase 数据库执行 [UserSession.sql](src/LinkWin.Api.Base/Infrastructure/UserSession.sql)。已有表时不重复创建。本次已在项目开发连接对应的库执行。其他环境部署前单独执行。
2. 确认管理员可以访问两个应用。普通账号须在 tb_Auth_AppsUser 有对应 UserId 和 AppsId 的有效记录。只允许管理员写入用户、应用及应用授权。应用的 AppsCode 为 BASE 或 BZSS。删除授权或禁用用户会使后续请求失效。
3. 同时发布 Base、Gateway、Bzss 和 File。四个服务的 JWT 签名、签发者和受众配置须一致。Bzss 和 File 调用 Base 的 /api/auth/me 核验会话，默认 http://127.0.0.1:6602。若独立部署，给这两个服务设置 Sso__BaseUrl，指向受信任的 Base 服务根地址，跨机器使用 HTTPS。避免将内部服务端口开放到公网。
4. 给网关和两个站点配置 HTTPS。当前 .env.production 写的是 HTTP，生产环境启用 Secure Cookie，浏览器不会通过普通 HTTP 站点保存它。构建时用 VITE_API_BASE_URL 设置两个前端共同的 HTTPS 网关地址。网关 Cors:AllowedOrigins 使用两个前端完整来源（协议、主机、端口，不含路径或末尾斜杠）。生产环境应移除开发来源。不要用通配符。反向代理要透传 Cookie、Set-Cookie、Authorization 和 X-LinkWin-App。
5. 分别在 web/LinkWinBase、web/LinkWinBzss 运行 npm run build 并发布 dist。构建时还需要 web/shared。旧版无 sid 的 JWT 已失效，上线后需重新登录一次。

## 地址示例

| 配置 | 同 IP 不同端口 | 同主域不同子域 |
|---|---|---|
| 两个前端 VITE_API_BASE_URL | https://服务器IP:6600 | https://api.example.com |
| 管理后台 VITE_OTHER_APP_URL | https://服务器IP:6680 | https://biz.example.com |
| 业务系统 VITE_OTHER_APP_URL | https://服务器IP:6670 | https://admin.example.com |

默认切换保留当前协议和主机，使用 6670/6680。访问时不要混用 localhost、IP 和域名。开发环境可用 http://localhost:6670 和 http://localhost:6680。不要将生产服务配置成 Development。相同主机上的所有端口共享 Cookie 范围，只在可信服务间使用。

## 会话行为

- 通过网关 /base/api/auth 下的 login、refresh、logout 发 POST，附 X-LinkWin-App（BASE 或 BZSS）和 credentials: include。Cookie 只发送至 /base/api/auth，未设置 Domain。me 和 apps 使用 Bearer。切换系统不传递 Token。
- JWT 默认 15 分钟，页面提前 90 秒续期。会话固定 7 天。SQL 只保存令牌摘要，轮换后允许上一个摘要并发使用 30 秒。多个页面同时续期仅一个响应设置新 Cookie。
- 同一浏览器退出后服务端立即拒绝旧会话，其他可见页面每 30 秒或重新获得焦点时检查。修改密码撤销该账号所有设备的会话。不同设备的普通退出独立。
- 管理后台和业务系统共用基础数据、文件以及业务服务的 /api/base 和 /api/basc。应用访问控制不能替代具体功能及数据权限。
- 可定期按 ExpireTime 归档过期会话。当前没有自动清理任务。

## 验证

从仓库根目录用 Node 24 运行 `node --test web/shared/sso.test.mjs`。部署后先在管理后台登录，从右上角账号菜单切换到业务系统，再退出并切回原页面。核对已撤销的令牌返回 401，未获应用授权的账号返回 403。
