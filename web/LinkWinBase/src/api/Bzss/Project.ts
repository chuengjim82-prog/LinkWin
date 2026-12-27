import { createCrudApi } from '@/api/Common/Crud'
import type {
  ProjectDto,
  ProjectCreateDto,
  ProjectUpdateDto,
  ProjectQueryDto
} from '@/types/Bzss/Project'
export const projectApi = createCrudApi<
  ProjectDto,
  ProjectCreateDto,
  ProjectUpdateDto,
  ProjectQueryDto
>('/bzss/projects')
