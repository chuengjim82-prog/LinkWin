import { createCrudApi, withAll } from '@/api/Common/Crud'
import type {
  DataInfoDto,
  DataInfoCreateDto,
  DataInfoUpdateDto,
  DataInfoQueryDto
} from '@/types/Auth/DataInfo'
export const dataInfoApi = withAll(
  createCrudApi<DataInfoDto, DataInfoCreateDto, DataInfoUpdateDto, DataInfoQueryDto>(
    '/auth/data-info'
  ),
  { all: true }
)
