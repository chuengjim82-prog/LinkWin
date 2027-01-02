using LinkWin.Ent.Base.Basc;
using LinkWin.Repo.Base.Basc;
using LinkWin.Repository;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Basc;
using Mapster;

namespace LinkWin.Serv.Base.Basc;

public partial class CodexService : ICodexService
{
    private readonly ICodexRepository _repo;

    public CodexService(ICodexRepository repo)
    {
        _repo = repo;
    }

    public async Task<CodexDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<CodexDto>();
    }

    public async Task<PagedResult<CodexDto>> PageAsync(CodexQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, ct);
        return new PagedResult<CodexDto>
        {
            Total = total,
            Items = items.Adapt<List<CodexDto>>()
        };
    }

    private static async Task<T> SaveAsync<T>(Codex entity, Func<Task<T>> write)
    {
        entity.Code = entity.Code.Trim();
        entity.NumBreak ??= string.Empty;
        if (string.IsNullOrEmpty(entity.DatePart)) entity.DatePart = null;
        try
        {
            return await write();
        }
        catch (Exception ex) when (ex.GetBaseException().Message.Contains("IX_tb_Basc_Codex_Code", StringComparison.OrdinalIgnoreCase))
        {
            throw new BusinessException("单据编码已存在，请更换编码（已删除的编码也不能重复使用）");
        }
    }

    public Task<int> CreateAsync(CodexCreateDto dto)
    {
        var entity = dto.Adapt<Codex>();
        return SaveAsync(entity, () => _repo.InsertAsync(entity));
    }

    public async Task UpdateAsync(int id, CodexUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException(MessageKeys.RecordNotFound, ApiCodes.NotFound);
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        if (await SaveAsync(e, () => _repo.UpdateAsync(e, before)) == 0)
            throw new BusinessException(MessageKeys.RecordDeleted, ApiCodes.NotFound);
    }

    public Task DeleteAsync(int id) => _repo.SoftDeleteAsync(id);
}
