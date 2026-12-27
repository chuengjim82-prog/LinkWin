import type { PagedQuery } from '@/types/Common/Api'
export interface DepartmentDto {
  id: number
  deptName: string | null
  empCount: number | null
  directorId: number | null
  remark: string | null
  isDeleted: boolean
  creatorId: number
  creatorNic: string
  createTime: string
  updaterId: number | null
  updaterNic: string | null
  updateTime: string | null
  deleterId: number | null
  deleterNic: string | null
  deleteTime: string | null
}

export interface DepartmentCreateDto {
  deptName: string | null
  empCount: number | null
  directorId: number | null
  remark: string | null
}

export interface DepartmentUpdateDto {
  deptName: string | null
  empCount: number | null
  directorId: number | null
  remark: string | null
}

export type DepartmentQueryDto = PagedQuery
