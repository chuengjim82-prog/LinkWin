namespace LinkWin.CodeGen;

/// <summary>一次代码生成的目标库。生成类型进对应区域项目，实体/仓储/服务基类仍来自 Base 项目，分页和统一响应契约来自 LinkWin.Core。</summary>
public sealed class AreaTarget
{
    public string Area { get; init; } = "";
    public string DatabaseName { get; init; } = "";
    public string ConnectionString { get; init; } = "";
    public string DbKey { get; init; } = "";
    public string EntityProject { get; init; } = "";
    public string RepositoryProject { get; init; } = "";
    public string DtosProject { get; init; } = "";
    public string ServiceProject { get; init; } = "";
    public string? ApiProject { get; init; }

    public string EntityNamespace => $"LinkWin.Ent.{Area}";
    public string RepositoryNamespace => $"LinkWin.Repo.{Area}";
    public string DtosNamespace => $"LinkWin.Dtos.{Area}";
    public string ServiceNamespace => $"LinkWin.Serv.{Area}";
    public string ApiNamespace => $"LinkWin.Api.{Area}";

    public const string EntityAbstractions = "LinkWin.Ent.Base.Abstractions";
    public const string RepositoryAbstractions = "LinkWin.Repo.Base.Abstractions";
    public const string ServiceAbstractions = "LinkWin.Serv.Base.Abstractions";
    public const string SharedDtos = "LinkWin.Core.Dtos";
}
