using Mapster;
using LinkWin.Repository;
using LinkWin.Ent.Base.Auth;
using LinkWin.Service;
using LinkWin.Dtos.Base.Auth;

namespace LinkWin.Serv.Base.Auth;

public partial class UserService
{
    public async Task<List<UserAppOptionDto>> AppOptionsAsync(long? userId)
    {
        var options = await _repo.AppOptionsAsync(userId);
        return options.Select(x => new UserAppOptionDto(x.Id, x.Code, x.Name, x.Granted)).ToList();
    }

    public async Task<long> CreateAsync(UserCreateDto dto)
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
        return dto.AppIds is { Length: > 0 }
            ? await _repo.SaveWithAppsAsync(entity, null, dto.AppIds)
            : await _repo.InsertAsync(entity);
    }

    public async Task UpdateAsync(long id, UserUpdateDto dto)
    {
        var entity = await _repo.GetAsync(id) ?? throw new BusinessException("记录不存在", 404);
        var before = AuditChanges.CaptureBefore(entity);
        var savedPassword = entity.Password;
        var savedPwdSalt = entity.PwdSalt;

        dto.Email = UserEmailHelper.Normalize(dto.Email);
        await EnsureEmailAvailableAsync(dto.Email, id);

        dto.Adapt(entity);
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

        if (dto.AppIds == null)
            await _repo.UpdateAsync(entity, before);
        else
            await _repo.SaveWithAppsAsync(entity, before, dto.AppIds);
    }

    async Task EnsureEmailAvailableAsync(string email, long? excludeUserId = null)
    {
        if (string.IsNullOrWhiteSpace(email))
            throw new BusinessException("邮箱不能为空", 400);
        if (await _repo.ExistsEmailAsync(email, excludeUserId))
            throw new BusinessException("邮箱已被使用", 400);
    }
}
