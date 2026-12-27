import type { PagedQuery } from '@/types/Common/Api'
export interface EmployeeDto {
  id: number
  departmentId: number | null
  userId: number | null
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

export interface EmployeeCreateDto {
  departmentId: number | null
  userId: number | null
  remark: string | null
}

export interface EmployeeUpdateDto {
  departmentId: number | null
  userId: number | null
  remark: string | null
}

export type EmployeeQueryDto = PagedQuery
