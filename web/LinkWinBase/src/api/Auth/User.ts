import { createCrudApi } from '@/api/Common/Crud'
import type { UserDto, UserCreateDto, UserUpdateDto, UserQueryDto } from '@/types/Auth/User'
export const userApi = createCrudApi<UserDto, UserCreateDto, UserUpdateDto, UserQueryDto>(
  '/auth/user'
)
