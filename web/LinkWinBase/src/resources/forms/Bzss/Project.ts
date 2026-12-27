import type { ProjectDto, ProjectCreateDto, ProjectUpdateDto } from '@/types/Bzss/Project'
export interface ProjectForm {
  projCode: string
  projName: string
  remark: string
}

export function projectToForm(row?: ProjectDto): ProjectForm {
  return {
    projCode: row?.projCode ?? '',
    projName: row?.projName ?? '',
    remark: row?.remark ?? ''
  }
}

export function projectToCreate(values: ProjectForm): ProjectCreateDto {
  return {
    projCode: values.projCode,
    projName: values.projName,
    remark: values.remark
  }
}

export function projectToUpdate(values: ProjectForm): ProjectUpdateDto {
  return {
    projCode: values.projCode,
    projName: values.projName,
    remark: values.remark
  }
}
