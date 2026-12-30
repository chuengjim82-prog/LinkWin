# 日期与时区

[开发规范总览](README.md)

## UTC 时间与用户时区

- 时间点按 UTC 写入，使用 `DateTime.UtcNow` 或 `DateTimeOffset.UtcDateTime`。接口接收带偏移的日期时间，统一转换到 UTC 后比较和存储。数据库读出的无 Kind 时间点按 UTC 解释，优先返回带 Z 的 ISO 8601。日历日期单独处理，生日、业务日期、有效期不换算。
- [系统时区迁移](../doc/sql/SystemTimeZone.sql) 在 Base 服务升级前执行。公共选项 `TimeZone` 使用 IANA 编码，`tb_Auth_User.TimeZone` 为 NULL 时由客户端跟随浏览器。仅允许用户通过个人偏好接口修改自己的时区，普通资料编辑不得覆盖。偏好不参与授权和会话过期判断。
- 统计、查询和导出采用客户端的有效时区，通过 `DisplayTimeZone.Resolve` 校验，缺省保持 UTC。按当地日历独立计算起止边界，使用 `>= start AND < end` 过滤原始 UTC 列，分桶与下钻采用同一时区，覆盖夏令时变化及非整小时偏移。
- Base 的 Excel 服务默认使用账号时区，跟随系统时读取客户端的 `X-LinkWin-TimeZone`，离线导出显式将有效时区传给 `GenerateXlsx`。UTC DateTime 和 DateTimeOffset 自动转换，数据库返回的无 Kind 时间点需显式设置列属性 `IsUtcInstant`。纯日期列使用 DateOnly 或日历值。

## 前端输入与展示

- Base、Bzss 共用顶栏的 TimeZoneSwitcher 和 [timeZone.ts](../web/shared/timeZone.ts)。用户偏好来自登录会话，空值表示跟随浏览器。用 `useLanguage().timeZone` 订阅当前 IANA 时区，切换后重新计算展示和统计，不刷新整页。
- UTC 时间点用 `formatInstant` 显示。后端返回的无偏移 SQL 时间按 UTC 解析，有 Z 或偏移的时间按其实际时刻解析。列表、卡片、详情和 CSV 导出使用相同规则。禁止截取原始时间伪装为当地时间或写死小时差。
- 日期时间输入用 `wallToUtc` 转换再提交。统计区间使用当地起点和下一个当地起点，分别换算为 UTC，左闭右开。按日、月和星期分组时同时提交 `timeZone`，将其纳入缓存与请求依赖。生日、业务日期、有效日期等日历字段只传 `YYYY-MM-DD`，不换算时区。
