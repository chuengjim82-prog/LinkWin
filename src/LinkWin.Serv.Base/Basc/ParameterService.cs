using LinkWin.Ent.Base.Basc;
using LinkWin.Repo.Base.Basc;
using LinkWin.Core.Dtos;
using LinkWin.Dtos.Base.Basc;
using Mapster;

namespace LinkWin.Serv.Base.Basc;

public partial class ParameterService : IParameterService
{
    private readonly IParameterRepository _repo;

    public ParameterService(IParameterRepository repo)
    {
        _repo = repo;
    }

    public async Task<ParameterDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        return e == null ? null : e.Adapt<ParameterDto>();
    }

    public async Task<PagedResult<ParameterDto>> PageAsync(ParameterQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, q.AppsId, ct);
        return new PagedResult<ParameterDto>
        {
            Total = total,
            Items = items.Adapt<List<ParameterDto>>()
        };
    }

    public async Task<ParameterValueDto?> ResolveAsync(string appCode, string paramCode, CancellationToken ct)
    {
        var row = await _repo.ResolveAsync(appCode, paramCode.Trim(), ct);
        return row == null ? null : new(row.ParamCode, row.ParamValue, row.ParamType);
    }

    private static Parameter Prepare(ParameterCreateDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.ParamCode) || string.IsNullOrWhiteSpace(dto.ParamName))
            throw new BusinessException("参数编码和名称必填");
        var row = dto.Adapt<Parameter>();
        row.ParamCode = dto.ParamCode.Trim();
        row.ParamName = dto.ParamName.Trim();
        return row;
    }

    public async Task<int> CreateAsync(ParameterCreateDto dto)
    {
        var row = Prepare(dto);
        await _repo.ValidateAsync(row);
        return await _repo.InsertAsync(row);
    }

    public async Task UpdateAsync(int id, ParameterUpdateDto dto)
    {
        var before = await _repo.GetAsync(id) ?? throw new BusinessException(MessageKeys.RecordNotFound, ApiCodes.NotFound);
        var row = Prepare(dto);
        row.Id = id;
        if (before.IsSysParam && (!row.IsSysParam || before.AppsId != row.AppsId || before.ParamCode != row.ParamCode))
            throw new BusinessException("内置参数不能修改编码、所属应用或取消内置");
        await _repo.ValidateAsync(row);
        await _repo.SaveAsync(row, before);
    }

    public async Task DeleteAsync(int id)
    {
        var before = await _repo.GetAsync(id) ?? throw new BusinessException(MessageKeys.RecordNotFound, ApiCodes.NotFound);
        if (before.IsSysParam) throw new BusinessException("内置参数不允许删除");
        var row = before.Adapt<Parameter>();
        row.IsDeleted = true;
        await _repo.SaveAsync(row, before);
    }
}
