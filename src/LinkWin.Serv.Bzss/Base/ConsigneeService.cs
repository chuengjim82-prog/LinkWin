using LinkWin.Repository;
using LinkWin.Core.Dtos;
using LinkWin.Ent.Bzss.Base;
using LinkWin.Repo.Bzss.Base;
using LinkWin.Dtos.Bzss.Base;
using Mapster;

namespace LinkWin.Serv.Bzss.Base;

public partial class ConsigneeService : IConsigneeService
{
    public static readonly string[] FileAttnTypes = ["ConsigneeCR", "VATCertificate", "NationalAddress", "ConsigneeLOA"];

    private readonly IConsigneeRepository _repo;

    public ConsigneeService(IConsigneeRepository repo)
    {
        _repo = repo;
    }

    public async Task<ConsigneeDto?> GetAsync(int id, CancellationToken ct = default)
    {
        var e = await _repo.GetAsync(id, ct);
        if (e == null) return null;
        var dto = e.Adapt<ConsigneeDto>();
        await FillFilesAsync([dto], ct);
        return dto;
    }

    public async Task<PagedResult<ConsigneeDto>> PageAsync(ConsigneeQueryDto q, CancellationToken ct = default)
    {
        var (total, items) = await _repo.PageAsync(q.Page, q.Size, q.Keyword, ct);
        var dtos = items.Adapt<List<ConsigneeDto>>();
        await FillFilesAsync(dtos, ct);
        return new PagedResult<ConsigneeDto>
        {
            Total = total,
            Items = dtos
        };
    }

    public Task<int> CreateAsync(ConsigneeCreateDto dto)
    {
        var entity = dto.Adapt<Consignee>();
        if (dto.FromBill)
        {
            entity.NameEn = System.Text.RegularExpressions.Regex.Replace(dto.NameEn.Trim(), @"\s+", " ");
            entity.Code = dto.Code.Trim();
            entity.IsActived = true;
        }
        return _repo.InsertWithFilesAsync(entity, FileAttnTypes, dto.FromBill);
    }

    public async Task UpdateAsync(int id, ConsigneeUpdateDto dto)
    {
        var e = await _repo.GetAsync(id) ?? throw new BusinessException(MessageKeys.RecordNotFound, ApiCodes.NotFound);
        var before = AuditChanges.CaptureBefore(e);
        dto.Adapt(e);
        e.Id = id;
        await _repo.UpdateAsync(e, before);
    }

    public Task DeleteAsync(int id) => _repo.SoftDeleteAsync(id);

    public async Task BindFileAsync(int fileId, ConsigneeFileBindDto dto)
    {
        var row = await _repo.GetFileAsync(fileId) ?? throw new BusinessException("文件记录不存在", ApiCodes.NotFound);
        if (dto.FormFileId <= 0)
        {
            row.FormFileId = 0;
            row.FileNameO = null;
            row.FileNameN = null;
        }
        else
        {
            row.FormFileId = dto.FormFileId;
            row.FileNameO = Trim(dto.FileNameO, 100);
            row.FileNameN = Trim(dto.FileNameN, 255);
        }
        await _repo.BindFileAsync(row);
    }

    async Task FillFilesAsync(List<ConsigneeDto> items, CancellationToken ct = default)
    {
        var files = await _repo.ListFilesAsync(items.Select(x => x.Id).ToList(), ct);
        var grouped = files
            .Where(x => x.ConsigneeId != null)
            .GroupBy(x => x.ConsigneeId!.Value)
            .ToDictionary(x => x.Key, x => x.Adapt<List<ConsigneeFileDto>>());
        foreach (var item in items)
            item.Files = grouped.GetValueOrDefault(item.Id) ?? [];
    }

    static string? Trim(string? value, int max)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        var text = value.Trim();
        return text.Length <= max ? text : text[..max];
    }
}
