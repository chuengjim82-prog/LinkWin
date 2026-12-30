# LinkWin 开发入口

先按[开发规范总览](rule/README.md)选择与任务相关的专题。规范正文统一在 `rule/` 维护，新增专题时更新总览。

- 所有库建表、加字段、改表和生成脚本前阅读[数据库规范](rule/Database.md)。禁止创建物理外键。
- 后端开发按 [src/AGENTS.md](src/AGENTS.md) 选择后端、接口和专项规范。
- 前端开发按 [web/AGENTS.md](web/AGENTS.md) 及目标应用入口查阅前端与界面规范。
- 跨层修改检查[权限](rule/Permission.md)、[多语言](rule/Language.md)、[文件存储](rule/FileStorage.md)和[日期与时区](rule/DateTime.md)中涉及的部分。交付前按[测试与交付](rule/Testing.md)验证。
