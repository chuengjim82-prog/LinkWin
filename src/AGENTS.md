# LinkWin 后端开发

遵循[后端代码约定](../doc/md/BackendConventions.md)。创建或调整控制器及代码生成模板时，先核对其中的 [API 控制器命名](../doc/md/BackendConventions.md#api-控制器命名)。

- 常规控制器使用实体原名加 `Controller`，主文件与类同名。资源路径使用实体名的小写连字符形式，保留实体本身的结尾。例如 `CityController.cs` 对应 `/api/basc/city`，`ServicesController.cs` 对应 `/api/base/services`。
- 生成规则变更后，从仓库根目录运行 `dotnet test tests/LinkWin.IntegrationTests --filter FullyQualifiedName~ControllerNamingTests`。该组测试无需数据库。
