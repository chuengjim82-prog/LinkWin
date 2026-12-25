using Mapster;
using LinkWin.Repository;
using LinkWin.Ent.Base.Auth;
using LinkWin.Service;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial class UserService
{
    public async Task<List<UserAppOptionDto>> AppOptionsAsync(int? userId, CancellationToken ct = default)
    {
        var options = await _repo.AppOptionsAsync(userId, ct);
        var names = await _languages.GetDisplayTextsAsync(options.Select(x => x.NameLtId), ct);
        return options.Select(x => new UserAppOptionDto(x.Id, x.Code, names.GetValueOrDefault(x.NameLtId) ?? x.Code, x.Grant != null, x.Grant?.IsAdmin ?? false, x.Grant?.BegDate, x.Grant?.EndDate)).ToList();
    }

    public async Task<int> CreateAsync(UserCreateDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Password))
            throw new BusinessException("密码不能为空");

        dto.Email = UserEmailHelper.Normalize(dto.Email);
        await EnsureEmailAvailableAsync(dto.Email);

        var entity = dto.Adapt<User>();
        entity.Email = dto.Email;
        var (hash, salt) = PasswordHelper.Hash(dto.Password);
        entity.Password = hash;
        entity.PwdSalt = salt;
        return await _repo.SaveWithAppsAsync(entity, null, dto.AppIds, true, dto.EmployeeId, MapGrants(dto.Grants));
    }

    public async Task UpdateAsync(int id, UserUpdateDto dto)
    {
        var entity = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", ApiCodes.NotFound);
        var before = AuditChanges.CaptureBefore(entity);
        var savedPassword = entity.Password;
        var savedPwdSalt = entity.PwdSalt;

        dto.Email = UserEmailHelper.Normalize(dto.Email);
        await EnsureEmailAvailableAsync(dto.Email, id);

        var preference = entity.Language;
        dto.Adapt(entity);
        if (!dto.HasLanguage) entity.Language = preference;
        entity.Id = id;
        entity.Email = dto.Email;

        if (!string.IsNullOrWhiteSpace(dto.Password))
        {
            var (hash, salt) = PasswordHelper.Hash(dto.Password);
            entity.Password = hash;
            entity.PwdSalt = salt;
        }
        else
        {
            entity.Password = savedPassword;
            entity.PwdSalt = savedPwdSalt;
        }

        await _repo.SaveWithAppsAsync(entity, before, dto.AppIds, dto.HasLanguage, dto.EmployeeId, MapGrants(dto.Grants));
    }

    private static AppAccess[]? MapGrants(UserAccessDto[]? grants) =>
        grants?.Select(g => g == null ? throw new BusinessException("授权内容不能为空")
            : new AppAccess(g.AppsId, g.IsAdmin, g.BegDate, g.EndDate)).ToArray();

    async Task EnsureEmailAvailableAsync(string email, int? excludeUserId = null)
    {
        if (string.IsNullOrWhiteSpace(email))
            throw new BusinessException("邮箱不能为空", ApiCodes.BadRequest);
        if (await _repo.ExistsEmailAsync(email, excludeUserId))
            throw new BusinessException("邮箱已被使用", ApiCodes.BadRequest);
    }
}
