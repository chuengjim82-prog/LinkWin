import { createCrudApi, withAll } from '@/api/Common/Crud'
import type {
  AppsMenuDto,
  AppsMenuCreateDto,
  AppsMenuUpdateDto,
  AppsMenuQueryDto
} from '@/types/Auth/AppsMenu'
export const appsMenuApi = withAll(
  createCrudApi<AppsMenuDto, AppsMenuCreateDto, AppsMenuUpdateDto, AppsMenuQueryDto>(
    '/auth/apps-menu'
  ),
  { all: true }
)
